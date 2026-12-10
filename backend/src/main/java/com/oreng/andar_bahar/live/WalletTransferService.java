package com.oreng.andar_bahar.live;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WalletTransferService {

	private static final Set<String> GAME_TYPES = Set.of(
			"bet", "win", "spin", "freespin", "bonus", "gamble", "gamble_collect", "tip", "commission", "refund");

	private final PlatformSessionRepository sessions;

	private final OperationsWallet wallet;

	public WalletTransferService(PlatformSessionRepository sessions, OperationsWallet wallet) {
		this.sessions = sessions;
		this.wallet = wallet;
	}

	public WalletTransferResponse transfer(String token, WalletTransferRequest request) {
		if (token == null || token.isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		PlatformSession session = sessions.findByToken(token.trim())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
		if (request == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transfer is missing");
		}
		String gameType = request.gameType() == null ? "" : request.gameType().trim();
		if (!GAME_TYPES.contains(gameType)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "game_type is not supported");
		}
		String roundId = required(request.roundId(), "roundid");
		BigDecimal bet = money(request.bet());
		BigDecimal win = money(request.win());
		checkAmounts(gameType, bet, win);
		String tranId = tranId(request.tranId(), session.getGid(), roundId);
		BigDecimal balance = wallet.transfer(new OperationsWallet.CreditTransfer(
				session.getToken(),
				session.getPartnerCode(),
				session.getGid(),
				bet,
				win,
				gameType,
				tranId,
				"refund".equals(gameType) ? 2 : 1,
				roundId));
		return new WalletTransferResponse(balance, session.getCurrency());
	}

	private static void checkAmounts(String gameType, BigDecimal bet, BigDecimal win) {
		boolean betDebit = bet.signum() > 0 && win.signum() == 0;
		boolean winCredit = bet.signum() == 0 && win.signum() >= 0;
		boolean ok = switch (gameType) {
			case "bet", "tip", "commission", "gamble", "refund" -> betDebit;
			case "win", "freespin", "bonus", "gamble_collect" -> winCredit;
			case "spin" -> bet.signum() >= 0 && win.signum() >= 0 && (bet.signum() > 0 || win.signum() > 0);
			default -> false;
		};
		if (!ok) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "bet and win do not match " + gameType);
		}
	}

	private static BigDecimal money(BigDecimal value) {
		BigDecimal amount = value == null ? BigDecimal.ZERO : value;
		if (amount.signum() < 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amounts cannot be negative");
		}
		return amount.setScale(2, RoundingMode.HALF_UP);
	}

	private static String tranId(String requested, String gid, String roundId) {
		if (requested != null && requested.matches("[A-Za-z0-9._:-]{1,80}")) return requested;
		return gid + "-" + roundId + "-" + UUID.randomUUID();
	}

	private static String required(String value, String name) {
		if (value == null || value.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " is required");
		}
		return value.trim();
	}

}
