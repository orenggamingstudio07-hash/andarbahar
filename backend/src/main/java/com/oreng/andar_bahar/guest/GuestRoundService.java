package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.bet.PlacedBet;
import com.oreng.andar_bahar.bet.PlacedBetRepository;
import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.game.Deck;
import com.oreng.andar_bahar.game.PlayingCard;
import com.oreng.andar_bahar.game.ProfitDeal;
import com.oreng.andar_bahar.game.RoundDeal;
import com.oreng.andar_bahar.live.PlatformSession;
import com.oreng.andar_bahar.live.PlatformSessionRepository;

@Service
public class GuestRoundService {

	private static final char[] ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();

	private static final int ROUND_ID_LENGTH = 6;

	private final GameSessionRepository sessions;

	private final GuestRoundRepository rounds;

	private final PlacedBetRepository bets;

	private final PlayerHistoryRepository histories;

	private final PlatformSessionRepository platformSessions;

	private final PlayMode playMode;

	private final Random random;

	private final Clock clock;

	private final BigDecimal profitPercent;

	private final Object table = new Object();

	@Autowired
	public GuestRoundService(
			GameSessionRepository sessions,
			GuestRoundRepository rounds,
			PlacedBetRepository bets,
			PlayerHistoryRepository histories,
			PlatformSessionRepository platformSessions,
			PlayMode playMode,
			@Value("${bet.round-profit-percent:0}") BigDecimal profitPercent) {
		this(sessions, rounds, bets, histories, platformSessions, playMode, new SecureRandom(), Clock.systemUTC(), profitPercent);
	}

	GuestRoundService(
			GameSessionRepository sessions,
			GuestRoundRepository rounds,
			PlacedBetRepository bets,
			PlayerHistoryRepository histories,
			PlatformSessionRepository platformSessions,
			PlayMode playMode,
			Random random,
			Clock clock) {
		this(sessions, rounds, bets, histories, platformSessions, playMode, random, clock, BigDecimal.ZERO);
	}

	GuestRoundService(
			GameSessionRepository sessions,
			GuestRoundRepository rounds,
			PlacedBetRepository bets,
			PlayerHistoryRepository histories,
			PlatformSessionRepository platformSessions,
			PlayMode playMode,
			Random random,
			Clock clock,
			BigDecimal profitPercent) {
		this.sessions = sessions;
		this.rounds = rounds;
		this.bets = bets;
		this.histories = histories;
		this.platformSessions = platformSessions;
		this.playMode = playMode;
		this.random = random;
		this.clock = clock;
		this.profitPercent = profitPercent == null ? BigDecimal.ZERO : profitPercent;
	}

	public GuestRoundResponse open(String token) {
		requireSession(token);
		synchronized (table) {
			return GuestRoundResponse.from(ensureCurrent(), clock.instant());
		}
	}

	public List<BetHistoryEntry> history(String token) {
		TableSession session = requireSession(token);
		rememberSettledBets(session);
		return histories.findTop20ByPlayerIdOrderByPlayedAtDesc(session.playerId()).stream()
				.map(PlayerHistory::toEntry)
				.toList();
	}

	public GuestRoundResponse deal(String token, String roundId) {
		requireSession(token);
		synchronized (table) {
			GuestRound round = rounds.findById(roundId)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
			if (!GuestRound.TABLE_KEY.equals(round.getTableKey())) {
				throw new ResponseStatusException(HttpStatus.NOT_FOUND);
			}
			if (GuestRound.STATUS_BEFORE_START.equals(round.getStatus())
					&& !clock.instant().isBefore(round.getBettingClosesAt())) {
				dealNow(round);
				round = rounds.save(round);
				recordHistory(round);
			}
			return GuestRoundResponse.from(round, clock.instant());
		}
	}

	private GuestRound ensureCurrent() {
		Instant now = clock.instant();
		GuestRound round = rounds.findFirstByTableKey(GuestRound.TABLE_KEY).orElse(null);
		if (round != null
				&& GuestRound.STATUS_BEFORE_START.equals(round.getStatus())
				&& !now.isBefore(round.getBettingClosesAt())) {
			dealNow(round);
			round = rounds.save(round);
			recordHistory(round);
		}
		if (round != null && (round.getNextRoundAt() == null || now.isBefore(round.getNextRoundAt()))) {
			return round;
		}
		if (round != null) {
			round.release();
			rounds.save(round);
		}
		return create(now);
	}

	private GuestRound create(Instant now) {
		PlayingCard card = Deck.draw(random);
		DuplicateKeyException lastConflict = null;
		for (int attempt = 0; attempt < 5; attempt++) {
			GuestRound round = GuestRound.openTable(card, nextRoundId(), now);
			try {
				return rounds.save(round);
			} catch (DuplicateKeyException ex) {
				lastConflict = ex;
				GuestRound current = rounds.findFirstByTableKey(GuestRound.TABLE_KEY).orElse(null);
				if (current != null) return current;
			}
		}
		throw lastConflict;
	}

	private void dealNow(GuestRound round) {
		if (GuestRound.STATUS_FINISHED.equals(round.getStatus())) return;
		PlayingCard middle = new PlayingCard(round.getRank(), round.getSuit());
		List<PlayingCard> shoe = ProfitDeal.shoe(middle, stakesFor(round.getId()), profitPercent, random);
		RoundDeal.Result result = RoundDeal.play(middle, shoe);
		round.finish(faces(result.andar()), faces(result.bahar()), result.winner());
		round.scheduleDeal(
				round.getBettingClosesAt().plusMillis(GuestRound.DEAL_PAUSE_MS),
				result.andar().size() + result.bahar().size());
	}

	private Map<String, BigDecimal> stakesFor(String roundId) {
		Map<String, BigDecimal> stakes = new HashMap<>();
		List<PlacedBet> placed = bets.findByRoundId(roundId);
		if (placed == null) return stakes;
		for (PlacedBet bet : placed) {
			if (bet.getSpotId() == null || bet.getAmount() == null || bet.getAmount().signum() <= 0) continue;
			stakes.merge(bet.getSpotId(), bet.getAmount(), BigDecimal::add);
		}
		return stakes;
	}

	private void recordHistory(GuestRound round) {
		if (!GuestRound.STATUS_FINISHED.equals(round.getStatus())) return;
		Map<String, Map<String, BigDecimal>> byPlayer = new HashMap<>();
		for (PlacedBet bet : bets.findByRoundId(round.getId())) {
			if (bet.getSessionId() == null || bet.getSpotId() == null || bet.getAmount() == null) continue;
			String playerId = playerId(bet.getSessionId());
			if (playerId == null) continue;
			byPlayer.computeIfAbsent(playerId, id -> new HashMap<>())
					.merge(bet.getSpotId(), bet.getAmount(), BigDecimal::add);
		}
		byPlayer.forEach((playerId, stakes) -> storeRound(playerId, round, stakes));
	}

	private void rememberSettledBets(TableSession session) {
		Map<String, Map<String, BigDecimal>> byRound = new HashMap<>();
		for (String sessionId : sessionIds(session)) {
			for (PlacedBet bet : bets.findBySessionId(sessionId)) {
				if (bet.getRoundId() == null || bet.getSpotId() == null || bet.getAmount() == null) continue;
				byRound.computeIfAbsent(bet.getRoundId(), id -> new HashMap<>())
						.merge(bet.getSpotId(), bet.getAmount(), BigDecimal::add);
			}
		}
		if (byRound.isEmpty()) return;
		for (GuestRound round : rounds.findAllById(byRound.keySet())) {
			if (!GuestRound.STATUS_FINISHED.equals(round.getStatus())) continue;
			storeRound(session.playerId(), round, byRound.get(round.getId()));
		}
	}

	private void storeRound(String playerId, GuestRound round, Map<String, BigDecimal> stakes) {
		if (playerId == null || playerId.isBlank() || round.getId() == null || stakes == null || stakes.isEmpty()) return;
		if (histories.existsByPlayerIdAndRoundId(playerId, round.getId())) return;
		BetHistoryEntry entry = BetHistoryEntry.from(round, stakes);
		if (entry.stake().signum() <= 0) return;
		try {
			histories.save(PlayerHistory.of(playerId, round, entry));
		} catch (DuplicateKeyException ex) {
			// Another request stored this player's round first.
		}
	}

	private List<String> sessionIds(TableSession session) {
		LinkedHashSet<String> ids = new LinkedHashSet<>();
		ids.add(session.id());
		for (GameSession game : sessions.findByPlayerId(session.playerId())) {
			if (game.getId() != null) ids.add(game.getId());
		}
		for (PlatformSession platform : platformSessions.findByUserId(session.playerId())) {
			if (platform.getId() != null) ids.add(platform.getId());
		}
		return List.copyOf(ids);
	}

	private String playerId(String sessionId) {
		GameSession guest = sessions.findById(sessionId).orElse(null);
		if (guest != null && guest.getPlayerId() != null && !guest.getPlayerId().isBlank()) {
			return guest.getPlayerId();
		}
		PlatformSession platform = platformSessions.findById(sessionId).orElse(null);
		if (platform == null) return null;
		if (platform.getUserId() != null && !platform.getUserId().isBlank()) return platform.getUserId();
		return platform.getId();
	}

	private TableSession requireSession(String token) {
		if (token == null || token.isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		GameSession guest = sessions.findByToken(token).orElse(null);
		if (guest != null) {
			playMode.requireGuest();
			return new TableSession(guest.getId(), guest.getPlayerId());
		}
		PlatformSession platform = platformSessions.findByToken(token)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
		playMode.requireLive();
		String playerId = platform.getUserId() != null ? platform.getUserId() : platform.getId();
		return new TableSession(platform.getId(), playerId);
	}

	private record TableSession(String id, String playerId) {
	}

	private static List<GuestRound.CardFace> faces(List<PlayingCard> cards) {
		return cards.stream().map(card -> new GuestRound.CardFace(card.rank(), card.suit())).toList();
	}

	private String nextRoundId() {
		char[] chars = new char[ROUND_ID_LENGTH];
		for (int i = 0; i < chars.length; i++) {
			chars[i] = ALPHABET[random.nextInt(ALPHABET.length)];
		}
		return new String(chars);
	}

}
