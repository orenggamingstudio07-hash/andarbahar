package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;
import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "player_histories")
@CompoundIndex(name = "player_round", def = "{'playerId': 1, 'roundId': 1}", unique = true)
public class PlayerHistory {

	@Id
	private String id;

	private String playerId;

	private String roundId;

	private BigDecimal stake;

	private BigDecimal won;

	private String status;

	private Instant playedAt;

	public PlayerHistory() {
	}

	public static PlayerHistory of(String playerId, GuestRound round, BetHistoryEntry entry) {
		PlayerHistory row = new PlayerHistory();
		row.playerId = playerId;
		row.roundId = entry.roundId();
		row.stake = entry.stake();
		row.won = entry.won();
		row.status = entry.status();
		row.playedAt = round.getCreatedAt() != null ? round.getCreatedAt() : Instant.now();
		return row;
	}

	public BetHistoryEntry toEntry() {
		return new BetHistoryEntry(roundId, stake, won, status);
	}

	public String getPlayerId() {
		return playerId;
	}

	public String getRoundId() {
		return roundId;
	}

	public BigDecimal getStake() {
		return stake;
	}

	public BigDecimal getWon() {
		return won;
	}

	public String getStatus() {
		return status;
	}

	public Instant getPlayedAt() {
		return playedAt;
	}

}
