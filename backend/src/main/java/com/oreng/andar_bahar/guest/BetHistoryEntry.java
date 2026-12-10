package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

import com.oreng.andar_bahar.game.BetPayout;
import com.oreng.andar_bahar.game.PlayingCard;

public record BetHistoryEntry(String roundId, BigDecimal stake, BigDecimal won, String status) {

	public static BetHistoryEntry from(GuestRound round, Map<String, BigDecimal> stakes) {
		BigDecimal stake = stakes.values().stream()
				.filter(amount -> amount != null && amount.signum() > 0)
				.reduce(BigDecimal.ZERO, BigDecimal::add)
				.setScale(2, RoundingMode.HALF_UP);
		BigDecimal won = BetPayout.credit(
				round.getRank(),
				round.getSuit(),
				round.getWinner(),
				cards(round.getAndar()),
				cards(round.getBahar()),
				stakes);
		return new BetHistoryEntry(round.getId(), stake, won, won.compareTo(stake) > 0 ? "WIN" : "LOST");
	}

	private static List<PlayingCard> cards(List<GuestRound.CardFace> faces) {
		if (faces == null) return List.of();
		return faces.stream().map(face -> new PlayingCard(face.getRank(), face.getSuit())).toList();
	}

}
