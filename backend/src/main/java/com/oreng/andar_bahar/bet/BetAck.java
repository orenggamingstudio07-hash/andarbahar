package com.oreng.andar_bahar.bet;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

public record BetAck(
		boolean ok,
		String tranId,
		String roundId,
		String spotId,
		BigDecimal amount,
		BigDecimal balance,
		String code,
		String message,
		boolean retryable,
		boolean sessionClosed) {

	public static BetAck accepted(PlacedBet bet) {
		return new BetAck(true, bet.getTranId(), bet.getRoundId(), bet.getSpotId(), bet.getAmount(), bet.getBalance(), null, null, false, false);
	}

	public static BetAck refused(String code, String message, boolean retryable, boolean sessionClosed) {
		return new BetAck(false, null, null, null, null, null, code, message, retryable, sessionClosed);
	}

	public Map<String, Object> payload() {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("ok", ok);
		body.put("tranId", tranId);
		body.put("roundId", roundId);
		body.put("spotId", spotId);
		body.put("amount", amount);
		body.put("balance", balance);
		body.put("code", code);
		body.put("message", message);
		body.put("retryable", retryable);
		body.put("sessionClosed", sessionClosed);
		return body;
	}

}
