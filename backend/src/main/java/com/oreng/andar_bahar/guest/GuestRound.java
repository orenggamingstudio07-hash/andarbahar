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

	@Id
	private String id;

	private String sessionId;

	private String playerId;

	private String status;

	private String rank;

	private String suit;

	private List<CardFace> andar = new ArrayList<>();

	private List<CardFace> bahar = new ArrayList<>();

	private String winner;

	private Instant createdAt;

	public static GuestRound beforeStart(GameSession session, PlayingCard card, String roundId) {
		return beforeStart(session.getId(), session.getPlayerId(), card, roundId);
	}

	public static GuestRound beforeStart(String sessionId, String playerId, PlayingCard card, String roundId) {
		GuestRound round = new GuestRound();
		round.id = roundId;
		round.sessionId = sessionId;
		round.playerId = playerId;
		round.status = STATUS_BEFORE_START;
		round.rank = card.rank();
		round.suit = card.suit();
		round.createdAt = Instant.now();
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

	public void finish(List<CardFace> andarCards, List<CardFace> baharCards, String winningSide) {
		this.andar = new ArrayList<>(andarCards);
		this.bahar = new ArrayList<>(baharCards);
		this.winner = winningSide;
		this.status = STATUS_FINISHED;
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
