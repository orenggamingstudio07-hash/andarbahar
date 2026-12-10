package com.oreng.andar_bahar.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class PlayMode {

	public static final String GUEST = "guest";

	public static final String LIVE = "live";

	private final String mode;

	public PlayMode(@Value("${app.mode:guest}") String mode) {
		String normalized = mode == null ? "" : mode.trim().toLowerCase();
		if (normalized.isEmpty()) normalized = GUEST;
		if (!GUEST.equals(normalized) && !LIVE.equals(normalized)) {
			throw new IllegalStateException("APP_MODE must be guest or live");
		}
		this.mode = normalized;
	}

	public String mode() {
		return mode;
	}

	public boolean live() {
		return LIVE.equals(mode);
	}

	public boolean guestSessionsEnabled() {
		return GUEST.equals(mode);
	}

	public void requireGuest() {
		if (live()) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Guest sessions are off");
		}
	}

	public void requireLive() {
		if (!live()) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Live mode is off");
		}
	}

}
