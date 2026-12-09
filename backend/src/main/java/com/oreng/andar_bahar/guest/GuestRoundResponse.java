package com.oreng.andar_bahar.guest;

import java.util.List;

public record GuestRoundResponse(
		String roundId,
		String status,
		Card card,
		List<Card> andar,
		List<Card> bahar,
		String winner) {

	public GuestRoundResponse(String roundId, String status, Card card) {
		this(roundId, status, card, List.of(), List.of(), null);
	}

	public record Card(String rank, String suit) {
	}

	public static GuestRoundResponse from(GuestRound round) {
		return new GuestRoundResponse(
				round.getId(),
				round.getStatus(),
				new Card(round.getRank(), round.getSuit()),
				faces(round.getAndar()),
				faces(round.getBahar()),
				round.getWinner());
	}

	private static List<Card> faces(List<GuestRound.CardFace> cards) {
		if (cards == null || cards.isEmpty()) return List.of();
		return cards.stream().map(card -> new Card(card.getRank(), card.getSuit())).toList();
	}

}
