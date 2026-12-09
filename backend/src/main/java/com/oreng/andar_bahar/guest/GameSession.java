package com.oreng.andar_bahar.guest;

import java.time.Instant;
import java.util.UUID;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "game_sessions")
public class GameSession {

	public static final String STATUS_STARTED = "STARTED";

	@Id
	private String id;

	private String playerId;

	@Indexed(unique = true)
	private String token;

	private String status;

	private Instant startedAt;

	public static GameSession start(String playerId) {
		GameSession session = new GameSession();
		session.playerId = playerId;
		session.token = UUID.randomUUID().toString();
		session.status = STATUS_STARTED;
		session.startedAt = Instant.now();
		return session;
	}

	public String getId() {
		return id;
	}

	public void setId(String id) {
		this.id = id;
	}

	public String getPlayerId() {
		return playerId;
	}

	public String getToken() {
		return token;
	}

	public String getStatus() {
		return status;
	}

	public Instant getStartedAt() {
		return startedAt;
	}

}
