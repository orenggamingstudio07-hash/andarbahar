package com.oreng.andar_bahar.bet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.game.PlayingCard;
import com.oreng.andar_bahar.guest.GameSession;
import com.oreng.andar_bahar.guest.GameSessionRepository;
import com.oreng.andar_bahar.guest.GuestRound;
import com.oreng.andar_bahar.guest.GuestRoundRepository;
import com.oreng.andar_bahar.live.PlatformSession;
import com.oreng.andar_bahar.live.PlatformSessionRepository;
import com.oreng.andar_bahar.live.WalletTransferRequest;
import com.oreng.andar_bahar.live.WalletTransferResponse;
import com.oreng.andar_bahar.live.WalletTransferService;

@ExtendWith(MockitoExtension.class)
class BetPlacementServiceTest {

	@Mock
	private PlacedBetRepository bets;

	@Mock
	private GameSessionRepository guestSessions;

	@Mock
	private GuestRoundRepository rounds;

	@Mock
	private PlatformSessionRepository platformSessions;

	@Mock
	private WalletTransferService transfers;

	private BetPlacementService placement;

	@BeforeEach
	void setUp() {
		placement = new BetPlacementService(bets, guestSessions, rounds, platformSessions, transfers, new BigDecimal("10000"));
	}

	@Test
	void theSameTranIdIsStoredOnce() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		GuestRound round = GuestRound.beforeStart(session, new PlayingCard("A", "spades"), "ROUND1");
		when(platformSessions.findByToken("guest-token")).thenReturn(Optional.empty());
		when(guestSessions.findByToken("guest-token")).thenReturn(Optional.of(session));
		when(bets.findByTranId("bet-1")).thenReturn(Optional.empty(), Optional.of(saved("bet-1")));
		when(rounds.findById("ROUND1")).thenReturn(Optional.of(round));
		when(bets.save(any(PlacedBet.class))).thenAnswer(invocation -> invocation.getArgument(0));

		BetAck first = placement.place("guest-token", "bet-1", "ROUND1", "andar", new BigDecimal("10"));
		BetAck second = placement.place("guest-token", "bet-1", "ROUND1", "andar", new BigDecimal("10"));

		assertThat(first.ok()).isTrue();
		assertThat(second.ok()).isTrue();
		assertThat(second.tranId()).isEqualTo("bet-1");
		verify(bets).save(any(PlacedBet.class));
		verify(transfers, never()).transfer(any(), any());
	}

	@Test
	void aFinishedRoundRefusesTheBet() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		GuestRound round = GuestRound.beforeStart(session, new PlayingCard("A", "spades"), "ROUND1");
		ReflectionTestUtils.setField(round, "status", GuestRound.STATUS_FINISHED);
		when(platformSessions.findByToken("guest-token")).thenReturn(Optional.empty());
		when(guestSessions.findByToken("guest-token")).thenReturn(Optional.of(session));
		when(bets.findByTranId("bet-1")).thenReturn(Optional.empty());
		when(rounds.findById("ROUND1")).thenReturn(Optional.of(round));

		assertThatThrownBy(() -> placement.place("guest-token", "bet-1", "ROUND1", "andar", new BigDecimal("10")))
				.isInstanceOf(ResponseStatusException.class);
		verify(bets, never()).save(any());
	}

	@Test
	void aLiveBetDebitsOnceAndARetryDoesNot() {
		PlatformSession platform = new PlatformSession();
		ReflectionTestUtils.setField(platform, "id", "plat-1");
		when(platformSessions.findByToken("live-token")).thenReturn(Optional.of(platform));
		GuestRound round = GuestRound.beforeStart("plat-1", "user-9", new PlayingCard("K", "hearts"), "ROUND1");
		when(rounds.findById("ROUND1")).thenReturn(Optional.of(round));
		PlacedBet stored = saved("bet-1");
		stored.setSessionId("plat-1");
		when(bets.findByTranId("bet-1")).thenReturn(Optional.empty(), Optional.of(stored));
		when(transfers.transfer("live-token", new WalletTransferRequest("ROUND1", "bet", new BigDecimal("10.00"), BigDecimal.ZERO, "bet-1")))
				.thenReturn(new WalletTransferResponse(new BigDecimal("990.00"), "INR"));
		when(bets.save(any(PlacedBet.class))).thenAnswer(invocation -> invocation.getArgument(0));

		BetAck first = placement.place("live-token", "bet-1", "ROUND1", "bahar", new BigDecimal("10"));
		BetAck second = placement.place("live-token", "bet-1", "ROUND1", "bahar", new BigDecimal("10"));

		assertThat(first.balance()).isEqualByComparingTo("990.00");
		assertThat(second.ok()).isTrue();
		verify(transfers).transfer(any(), any());
	}

	@Test
	void aRoundStopsAtTenThousandForThatPlayer() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		GuestRound round = GuestRound.beforeStart(session, new PlayingCard("A", "spades"), "ROUND1");
		when(platformSessions.findByToken("guest-token")).thenReturn(Optional.empty());
		when(guestSessions.findByToken("guest-token")).thenReturn(Optional.of(session));
		when(bets.findByTranId("bet-over")).thenReturn(Optional.empty());
		when(rounds.findById("ROUND1")).thenReturn(Optional.of(round));
		when(bets.findBySessionIdAndRoundId("session-1", "ROUND1")).thenReturn(List.of(saved("bet-full", "10000.00")));

		assertThatThrownBy(() -> placement.place("guest-token", "bet-over", "ROUND1", "bahar", new BigDecimal("10")))
				.isInstanceOf(ResponseStatusException.class)
				.hasMessageContaining("10,000");
		verify(bets, never()).save(any());
		verify(transfers, never()).transfer(any(), any());
	}

	@Test
	void nineThousandNineHundredLeavesRoomForOneHundred() {
		PlatformSession platform = new PlatformSession();
		ReflectionTestUtils.setField(platform, "id", "plat-1");
		when(platformSessions.findByToken("live-token")).thenReturn(Optional.of(platform));
		GuestRound round = GuestRound.beforeStart("plat-1", "user-9", new PlayingCard("K", "hearts"), "ROUND1");
		when(rounds.findById("ROUND1")).thenReturn(Optional.of(round));
		when(bets.findByTranId("bet-fit")).thenReturn(Optional.empty());
		when(bets.findByTranId("bet-over")).thenReturn(Optional.empty());
		when(bets.findBySessionIdAndRoundId("plat-1", "ROUND1")).thenReturn(List.of(saved("bet-so-far", "9900.00")));
		when(transfers.transfer("live-token", new WalletTransferRequest("ROUND1", "bet", new BigDecimal("100.00"), BigDecimal.ZERO, "bet-fit")))
				.thenReturn(new WalletTransferResponse(new BigDecimal("500.00"), "INR"));
		when(bets.save(any(PlacedBet.class))).thenAnswer(invocation -> invocation.getArgument(0));

		BetAck fit = placement.place("live-token", "bet-fit", "ROUND1", "andar", new BigDecimal("100"));

		assertThat(fit.ok()).isTrue();
		assertThat(fit.amount()).isEqualByComparingTo("100.00");
		assertThatThrownBy(() -> placement.place("live-token", "bet-over", "ROUND1", "bahar", new BigDecimal("200")))
				.isInstanceOf(ResponseStatusException.class);
		verify(transfers).transfer(any(), any());
	}

	private static PlacedBet saved(String tranId) {
		return saved(tranId, "10.00");
	}

	private static PlacedBet saved(String tranId, String amount) {
		PlacedBet bet = new PlacedBet();
		bet.setTranId(tranId);
		bet.setSessionId("session-1");
		bet.setRoundId("ROUND1");
		bet.setSpotId("andar");
		bet.setAmount(new BigDecimal(amount));
		return bet;
	}

}
