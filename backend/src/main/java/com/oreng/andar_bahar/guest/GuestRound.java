package com.oreng.andar_bahar.guest;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import com.oreng.andar_bahar.game.PlayingCard;

@Document(collection = "guest_rounds")
public class GuestRound {

	public static final String STATUS_BEFORE_START = "BEFORE_START";

	public static final String STATUS_FINISHED = "FINISHED";

	public static final String TABLE_KEY = "current";

	/** Quiet time after betting closes, so the closed announcement finishes before the first card. */
	public static final long DEAL_PAUSE_MS = 2_500L;

	@Id
	private String id;

	private String tableKey;

	private String sessionId;

	private String playerId;

	private String status;

	private String rank;

	private String suit;

	private List<CardFace> andar = new ArrayList<>();

	private List<CardFace> bahar = new ArrayList<>();

	private String winner;

	private Instant createdAt;

	private Instant bettingOpensAt;

	private Instant bettingClosesAt;

	private Instant dealtAt;

	private Instant animationEndsAt;

	private Instant resultEndsAt;

	private Instant nextRoundAt;

	public static GuestRound beforeStart(GameSession session, PlayingCard card, String roundId) {
		return beforeStart(session.getId(), session.getPlayerId(), card, roundId);
	}

	public static GuestRound beforeStart(String sessionId, String playerId, PlayingCard card, String roundId) {
		GuestRound round = openTable(card, roundId, Instant.now());
		round.sessionId = sessionId;
		round.playerId = playerId;
		return round;
	}

	public static GuestRound openTable(PlayingCard card, String roundId, Instant now) {
		GuestRound round = new GuestRound();
		round.id = roundId;
		round.tableKey = TABLE_KEY;
		round.status = STATUS_BEFORE_START;
		round.rank = card.rank();
		round.suit = card.suit();
		round.createdAt = now;
		round.bettingOpensAt = now.plusMillis(3_000);
		round.bettingClosesAt = round.bettingOpensAt.plusMillis(25_000);
		return round;
	}

	public String getId() {
		return id;
	}

	public String getSessionId() {
		return sessionId;
	}

	public String getPlayerId() {
		return playerId;
	}

	public String getStatus() {
		return status;
	}

	public String getRank() {
		return rank;
	}

	public String getSuit() {
		return suit;
	}

	public List<CardFace> getAndar() {
		return andar;
	}

	public List<CardFace> getBahar() {
		return bahar;
	}

	public String getWinner() {
		return winner;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public String getTableKey() {
		return tableKey;
	}

	public Instant getBettingOpensAt() {
		return bettingOpensAt;
	}

	public Instant getBettingClosesAt() {
		return bettingClosesAt;
	}

	public Instant getDealtAt() {
		return dealtAt;
	}

	public Instant getAnimationEndsAt() {
		return animationEndsAt;
	}

	public Instant getResultEndsAt() {
		return resultEndsAt;
	}

	public Instant getNextRoundAt() {
		return nextRoundAt;
	}

	public void finish(List<CardFace> andarCards, List<CardFace> baharCards, String winningSide) {
		this.andar = new ArrayList<>(andarCards);
		this.bahar = new ArrayList<>(baharCards);
		this.winner = winningSide;
		this.status = STATUS_FINISHED;
	}

	public void scheduleDeal(Instant dealtAt, int steps) {
		int count = Math.max(1, steps);
		this.dealtAt = dealtAt;
		this.animationEndsAt = dealtAt.plusMillis(count * 1_200L);
		this.resultEndsAt = this.animationEndsAt.plusMillis(5_000);
		this.nextRoundAt = this.resultEndsAt.plusMillis(5_000);
	}

	public void release() {
		this.tableKey = null;
	}

	public static class CardFace {

		private String rank;

		private String suit;

		public CardFace() {
		}

		public CardFace(String rank, String suit) {
			this.rank = rank;
			this.suit = suit;
		}

		public String getRank() {
			return rank;
		}

		public String getSuit() {
			return suit;
		}

	}

}
