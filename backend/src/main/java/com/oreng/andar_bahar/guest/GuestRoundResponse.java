package com.oreng.andar_bahar.guest;

import java.time.Instant;
import java.util.List;

public record GuestRoundResponse(
		String roundId,
		String status,
		Card card,
		List<Card> andar,
		List<Card> bahar,
		String winner,
		Instant serverTime,
		Instant bettingOpensAt,
		Instant bettingClosesAt,
		Instant dealtAt,
		Instant animationEndsAt,
		Instant resultEndsAt,
		Instant nextRoundAt) {

	public GuestRoundResponse(String roundId, String status, Card card) {
		this(roundId, status, card, List.of(), List.of(), null);
	}

	public GuestRoundResponse(
			String roundId,
			String status,
			Card card,
			List<Card> andar,
			List<Card> bahar,
			String winner) {
		this(roundId, status, card, andar, bahar, winner, null, null, null, null, null, null, null);
	}

	public record Card(String rank, String suit) {
	}

	public static GuestRoundResponse from(GuestRound round, Instant serverTime) {
		boolean dealt = GuestRound.STATUS_FINISHED.equals(round.getStatus());
		return new GuestRoundResponse(
				round.getId(),
				round.getStatus(),
				new Card(round.getRank(), round.getSuit()),
				dealt ? faces(round.getAndar()) : List.of(),
				dealt ? faces(round.getBahar()) : List.of(),
				dealt ? round.getWinner() : null,
				serverTime,
				round.getBettingOpensAt(),
				round.getBettingClosesAt(),
				dealt ? round.getDealtAt() : null,
				dealt ? round.getAnimationEndsAt() : null,
				dealt ? round.getResultEndsAt() : null,
				dealt ? round.getNextRoundAt() : null);
	}

	private static List<Card> faces(List<GuestRound.CardFace> cards) {
		if (cards == null || cards.isEmpty()) return List.of();
		return cards.stream().map(card -> new Card(card.getRank(), card.getSuit())).toList();
	}

}
