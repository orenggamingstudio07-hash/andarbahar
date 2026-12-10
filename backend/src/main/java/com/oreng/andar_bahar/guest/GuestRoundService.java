package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.bet.PlacedBet;
import com.oreng.andar_bahar.bet.PlacedBetRepository;
import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.game.Deck;
import com.oreng.andar_bahar.game.PlayingCard;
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

	private final PlatformSessionRepository platformSessions;

	private final PlayMode playMode;

	private final Random random;

	private final Clock clock;

	private final Object table = new Object();

	@Autowired
	public GuestRoundService(
			GameSessionRepository sessions,
			GuestRoundRepository rounds,
			PlacedBetRepository bets,
			PlatformSessionRepository platformSessions,
			PlayMode playMode) {
		this(sessions, rounds, bets, platformSessions, playMode, new SecureRandom(), Clock.systemUTC());
	}

	GuestRoundService(
			GameSessionRepository sessions,
			GuestRoundRepository rounds,
			PlacedBetRepository bets,
			PlatformSessionRepository platformSessions,
			PlayMode playMode,
			Random random,
			Clock clock) {
		this.sessions = sessions;
		this.rounds = rounds;
		this.bets = bets;
		this.platformSessions = platformSessions;
		this.playMode = playMode;
		this.random = random;
		this.clock = clock;
	}

	public GuestRoundResponse open(String token) {
		requireSession(token);
		synchronized (table) {
			return GuestRoundResponse.from(ensureCurrent(), clock.instant());
		}
	}

	public List<BetHistoryEntry> history(String token) {
		TableSession session = requireSession(token);
		Map<String, Map<String, BigDecimal>> byRound = new HashMap<>();
		for (PlacedBet bet : bets.findBySessionId(session.id())) {
			if (bet.getRoundId() == null || bet.getSpotId() == null || bet.getAmount() == null) continue;
			byRound.computeIfAbsent(bet.getRoundId(), id -> new HashMap<>())
					.merge(bet.getSpotId(), bet.getAmount(), BigDecimal::add);
		}
		if (byRound.isEmpty()) return List.of();
		return rounds.findAllById(byRound.keySet()).stream()
				.filter(round -> GuestRound.STATUS_FINISHED.equals(round.getStatus()))
				.sorted(Comparator.comparing(GuestRound::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
				.map(round -> BetHistoryEntry.from(round, byRound.get(round.getId())))
				.limit(20)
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
		List<PlayingCard> shoe = new ArrayList<>(Deck.without(middle));
		Collections.shuffle(shoe, random);
		RoundDeal.Result result = RoundDeal.play(middle, shoe);
		round.finish(faces(result.andar()), faces(result.bahar()), result.winner());
		round.scheduleDeal(
				round.getBettingClosesAt().plusMillis(GuestRound.DEAL_PAUSE_MS),
				result.andar().size() + result.bahar().size());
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
