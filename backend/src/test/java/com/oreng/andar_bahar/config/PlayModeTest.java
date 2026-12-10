package com.oreng.andar_bahar.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class PlayModeTest {

	@Test
	void guestIsTheDefault() {
		PlayMode mode = new PlayMode("  ");

		assertThat(mode.mode()).isEqualTo(PlayMode.GUEST);
		assertThat(mode.guestSessionsEnabled()).isTrue();
		assertThat(mode.live()).isFalse();
	}

	@Test
	void liveTurnsGuestSessionsOff() {
		PlayMode mode = new PlayMode("LIVE");

		assertThat(mode.mode()).isEqualTo(PlayMode.LIVE);
		assertThat(mode.guestSessionsEnabled()).isFalse();
		assertThat(mode.live()).isTrue();
		assertThatThrownBy(mode::requireGuest)
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.FORBIDDEN);
	}

	@Test
	void guestModeRejectsLiveLaunch() {
		PlayMode mode = new PlayMode("guest");

		assertThat(mode.live()).isFalse();
		assertThatThrownBy(mode::requireLive)
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.FORBIDDEN);
	}

	@Test
	void unknownModeIsRejected() {
		assertThatThrownBy(() -> new PlayMode("demo"))
				.isInstanceOf(IllegalStateException.class)
				.hasMessage("APP_MODE must be guest or live");
	}

}
