package com.oreng.andar_bahar.guest;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "players")
public class Player {

	public static final String GUEST_NAME = "Guest";

	@Id
	private String id;

	private String displayName;

	private boolean guest;

	private Instant createdAt;

	public static Player guest() {
		Player player = new Player();
		player.displayName = GUEST_NAME;
		player.guest = true;
		player.createdAt = Instant.now();
		return player;
	}

	public String getId() {
		return id;
	}

	public void setId(String id) {
		this.id = id;
	}

	public String getDisplayName() {
		return displayName;
	}

	public boolean isGuest() {
		return guest;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
