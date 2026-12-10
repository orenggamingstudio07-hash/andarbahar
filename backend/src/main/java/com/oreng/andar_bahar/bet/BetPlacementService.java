package com.oreng.andar_bahar.bet;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.guest.GameSession;
import com.oreng.andar_bahar.guest.GameSessionRepository;
import com.oreng.andar_bahar.guest.GuestRound;
import com.oreng.andar_bahar.guest.GuestRoundRepository;
import com.oreng.andar_bahar.live.PlatformSession;
import com.oreng.andar_bahar.live.PlatformSessionRepository;
import com.oreng.andar_bahar.live.WalletTransferRequest;
import com.oreng.andar_bahar.live.WalletTransferResponse;
import com.oreng.andar_bahar.live.WalletTransferService;

@Service
public class BetPlacementService {

	static final Set<String> SPOTS = Set.of(
			"andar", "bahar", "first-andar", "first-3", "first-bahar",
			"1-5", "6-10", "11-15", "16-20", "21-25", "26-30", "31-35", "36-40", "41-plus");

	private final ConcurrentHashMap<String, Object> roundLocks = new ConcurrentHashMap<>();

	private final BigDecimal roundLimit;

	private final PlacedBetRepository bets;

	private final GameSessionRepository guestSessions;

	private final GuestRoundRepository rounds;

	private final PlatformSessionRepository platformSessions;

	private final WalletTransferService transfers;

	public BetPlacementService(
			PlacedBetRepository bets,
			GameSessionRepository guestSessions,
			GuestRoundRepository rounds,
			PlatformSessionRepository platformSessions,
			WalletTransferService transfers,
			@Value("${bet.round-limit:10000}") BigDecimal roundLimit) {
		this.bets = bets;
		this.guestSessions = guestSessions;
		this.rounds = rounds;
		this.platformSessions = platformSessions;
		this.transfers = transfers;
		if (roundLimit == null || roundLimit.signum() <= 0) {
			throw new IllegalStateException("ROUND_BET_LIMIT must be greater than 0");
		}
		this.roundLimit = roundLimit.setScale(2, RoundingMode.HALF_UP);
	}

	public BigDecimal roundLimit() {
		return roundLimit;
	}

	public boolean known(String token) {
		if (token == null || token.isBlank()) return false;
		return platformSessions.findByToken(token).isPresent() || guestSessions.findByToken(token).isPresent();
	}

	public BetAck place(String token, String tranId, String roundId, String spotId, BigDecimal amount) {
		String sessionId = sessionId(token);
		String id = tranId(tranId);
		String round = required(roundId, "roundId");
		String spot = required(spotId, "spotId");
		if (!SPOTS.contains(spot)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown bet");
		}
		BigDecimal stake = money(amount);
		if (stake.signum() <= 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bet amount is required");
		}
		synchronized (roundLocks.computeIfAbsent(sessionId + "|" + round, key -> new Object())) {
			PlacedBet again = bets.findByTranId(id).orElse(null);
			if (again != null) {
				if (!sessionId.equals(again.getSessionId())) {
					throw new ResponseStatusException(HttpStatus.CONFLICT, "ERR-0011");
				}
				return BetAck.accepted(again);
			}
			requireOpenRound(round);
			requireWithinLimit(sessionId, round, stake);
			BigDecimal balance = null;
			if (platformSessions.findByToken(token).isPresent()) {
				WalletTransferResponse response = transfers.transfer(token, new WalletTransferRequest(round, "bet", stake, BigDecimal.ZERO, id));
				balance = response.balance();
			}
			PlacedBet bet = new PlacedBet();
			bet.setTranId(id);
			bet.setSessionId(sessionId);
			bet.setRoundId(round);
			bet.setSpotId(spot);
			bet.setAmount(stake);
			bet.setBalance(balance);
			try {
				return BetAck.accepted(bets.save(bet));
			} catch (DuplicateKeyException ex) {
				return BetAck.accepted(bets.findByTranId(id).orElseThrow(() -> ex));
			}
		}
	}

	public List<BetAck> list(String token, String roundId) {
		String sessionId = sessionId(token);
		return bets.findBySessionIdAndRoundId(sessionId, required(roundId, "roundId")).stream()
				.map(BetAck::accepted)
				.toList();
	}

	public void clear(String token, String roundId) {
		String sessionId = sessionId(token);
		bets.deleteBySessionIdAndRoundId(sessionId, required(roundId, "roundId"));
	}

	private void requireWithinLimit(String sessionId, String roundId, BigDecimal stake) {
		BigDecimal already = bets.findBySessionIdAndRoundId(sessionId, roundId).stream()
				.map(PlacedBet::getAmount)
				.filter(amount -> amount != null)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
		if (already.add(stake).compareTo(roundLimit) > 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, limitMessage());
		}
	}

	private String limitMessage() {
		NumberFormat format = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
		format.setGroupingUsed(true);
		format.setMaximumFractionDigits(2);
		format.setMinimumFractionDigits(roundLimit.stripTrailingZeros().scale() > 0 ? 2 : 0);
		return "A round is limited to ₹" + format.format(roundLimit);
	}

	private void requireOpenRound(String roundId) {
		GuestRound round = rounds.findById(roundId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Round was not found"));
		if (!GuestRound.TABLE_KEY.equals(round.getTableKey())
				|| !GuestRound.STATUS_BEFORE_START.equals(round.getStatus())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Betting is closed");
		}
		if (round.getBettingClosesAt() != null && !Instant.now().isBefore(round.getBettingClosesAt())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Betting is closed");
		}
	}

	private String sessionId(String token) {
		if (token == null || token.isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		PlatformSession platform = platformSessions.findByToken(token).orElse(null);
		if (platform != null) return platform.getId();
		GameSession guest = guestSessions.findByToken(token)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
		return guest.getId();
	}

	private static BigDecimal money(BigDecimal value) {
		if (value == null) return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
		if (value.signum() < 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bet amount is required");
		}
		return value.setScale(2, RoundingMode.HALF_UP);
	}

	private static String tranId(String value) {
		String id = required(value, "tranId");
		if (!id.matches("[A-Za-z0-9._:-]{1,80}")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tranId is invalid");
		}
		return id;
	}

	private static String required(String value, String name) {
		if (value == null || value.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " is required");
		}
		return value.trim();
	}

}
