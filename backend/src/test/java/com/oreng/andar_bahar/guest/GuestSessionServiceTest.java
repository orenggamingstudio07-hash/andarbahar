package com.oreng.andar_bahar.guest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class GuestSessionServiceTest {

	@Mock
	private PlayerRepository players;

	@Mock
	private WalletRepository wallets;

	@Mock
	private GameSessionRepository sessions;

	@InjectMocks
	private GuestSessionService guestSessions;

	@Test
	void startCreatesGuestProfileWalletAndSession() {
		when(players.save(any(Player.class))).thenAnswer(invocation -> {
			Player player = invocation.getArgument(0);
			player.setId("player-1");
			return player;
		});
		when(wallets.save(any(Wallet.class))).thenAnswer(invocation -> {
			Wallet wallet = invocation.getArgument(0);
			wallet.setId("wallet-1");
			return wallet;
		});
		when(sessions.save(any(GameSession.class))).thenAnswer(invocation -> {
			GameSession session = invocation.getArgument(0);
			session.setId("session-1");
			return session;
		});

		GuestSessionResponse response = guestSessions.start();

		assertThat(response.sessionId()).isEqualTo("session-1");
		assertThat(response.token()).isNotBlank();
		assertThat(response.status()).isEqualTo(GameSession.STATUS_STARTED);
		assertThat(response.player().id()).isEqualTo("player-1");
		assertThat(response.player().name()).isEqualTo("Guest");
		assertThat(response.player().guest()).isTrue();
		assertThat(response.wallet().balance()).isEqualByComparingTo(Wallet.GUEST_OPENING_BALANCE);
		assertThat(response.wallet().currency()).isEqualTo("INR");
	}

}
