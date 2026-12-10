package com.oreng.andar_bahar.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class LiveSessionServiceTest {

	@Mock
	private PlatformSessionRepository sessions;

	@Mock
	private OperationsWallet wallet;

	private LiveSessionService liveSessions;

	@BeforeEach
	void setUp() {
		liveSessions = new LiveSessionService(sessions, wallet);
	}

	@Test
	void launchLoadsTheOperatorBalanceBeforeTheFirstBet() {
		when(sessions.findByToken("launch-token")).thenReturn(Optional.empty());
		when(wallet.balance("launch-token", "ALPHA-TEST")).thenReturn(new BigDecimal("2500.00"));
		when(sessions.save(any(PlatformSession.class))).thenAnswer(invocation -> {
			PlatformSession session = invocation.getArgument(0);
			session.setCreatedAt(session.getCreatedAt());
			return session;
		});

		LiveSessionResponse response = liveSessions.start(new LiveLaunchRequest(
				"launch-token",
				"ALPHA-TEST",
				"game-1",
				"ANDAR_BAHAR",
				"Asha",
				"player-9",
				null,
				null,
				"ext-1",
				"https://lobby.example/home"));

		assertThat(response.status()).isEqualTo(PlatformSession.STATUS_LIVE);
		assertThat(response.player().name()).isEqualTo("Asha");
		assertThat(response.player().guest()).isFalse();
		assertThat(response.player().id()).isEqualTo("player-9");
		assertThat(response.wallet().balance()).isEqualByComparingTo("2500.00");
		assertThat(response.wallet().currency()).isEqualTo("INR");
		assertThat(response.lang()).isEqualTo("en");
		assertThat(response.closeUrl()).isEqualTo("https://lobby.example/home");
		assertThat(response.partnerCode()).isEqualTo("ALPHA-TEST");
		assertThat(response.gid()).isEqualTo("game-1");
		assertThat(response.gameCode()).isEqualTo("ANDAR_BAHAR");
	}

	@Test
	void sameLaunchTokenIsReused() {
		PlatformSession stored = new PlatformSession();
		stored.setToken("launch-token");
		stored.setUsername("Asha");
		stored.setCurrency("INR");
		stored.setLang("en");
		stored.setPartnerCode("ALPHA-TEST");
		stored.setGid("game-1");
		stored.setGameCode("ANDAR_BAHAR");
		when(sessions.findByToken("launch-token")).thenReturn(Optional.of(stored));
		when(wallet.balance("launch-token", "ALPHA-TEST")).thenReturn(new BigDecimal("2500.00"));

		LiveSessionResponse response = liveSessions.start(new LiveLaunchRequest(
				"launch-token", "ALPHA-TEST", "game-1", "ANDAR_BAHAR", "Asha", null, "INR", "en", null, null));

		assertThat(response.player().name()).isEqualTo("Asha");
		verify(sessions, never()).save(any());
	}

	@Test
	void missingTokenIsRejected() {
		assertThatThrownBy(() -> liveSessions.start(new LiveLaunchRequest(
				" ", "ALPHA-TEST", "game-1", "ANDAR_BAHAR", "Asha", null, null, null, null, null)))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.BAD_REQUEST);
	}

	@Test
	void closeUrlMustBeAnHttpLobby() {
		when(sessions.findByToken("launch-token")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> liveSessions.start(new LiveLaunchRequest(
				"launch-token", "ALPHA-TEST", "game-1", "ANDAR_BAHAR", "Asha", null, "INR", "en", null, "javascript:alert(1)")))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.BAD_REQUEST);
	}

}
