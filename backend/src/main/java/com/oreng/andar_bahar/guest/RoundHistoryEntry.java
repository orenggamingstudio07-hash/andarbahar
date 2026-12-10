package com.oreng.andar_bahar.guest;

public record RoundHistoryEntry(String roundId, String winner, String rank, String suit, int cards) {

	public static RoundHistoryEntry from(GuestRound round) {
		int andar = round.getAndar() == null ? 0 : round.getAndar().size();
		int bahar = round.getBahar() == null ? 0 : round.getBahar().size();
		return new RoundHistoryEntry(round.getId(), round.getWinner(), round.getRank(), round.getSuit(), andar + bahar);
	}

}
