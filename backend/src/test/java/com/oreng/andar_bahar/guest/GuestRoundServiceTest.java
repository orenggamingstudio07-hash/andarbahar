package com.oreng.andar_bahar.guest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.bet.PlacedBet;
import com.oreng.andar_bahar.bet.PlacedBetRepository;
import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.game.Deck;
import com.oreng.andar_bahar.game.PlayingCard;
import com.oreng.andar_bahar.game.RoundDeal;
import com.oreng.andar_bahar.live.PlatformSession;
import com.oreng.andar_bahar.live.PlatformSessionRepository;

@ExtendWith(MockitoExtension.class)
class GuestRoundServiceTest {

	@Mock
	private GameSessionRepository sessions;

	@Mock
	private GuestRoundRepository rounds;

	@Mock
	private PlacedBetRepository bets;

	@Mock
	private PlatformSessionRepository platformSessions;

	@Mock
	private Random random;

	private GuestRoundService service(String mode) {
		return new GuestRoundService(sessions, rounds, bets, platformSessions, new PlayMode(mode), random, Clock.systemUTC());
	}

	@Test
	void openDrawsADeckCardAndKeepsTheRoundBeforeStart() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(session));
		when(random.nextInt(anyInt())).thenReturn(0);
		when(rounds.findFirstByTableKey(GuestRound.TABLE_KEY)).thenReturn(Optional.empty());
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> invocation.getArgument(0));

		GuestRoundService guestRounds = service("guest");
		GuestRoundResponse response = guestRounds.open("token-1");

		assertThat(response.roundId()).isEqualTo("AAAAAA");
		assertThat(response.status()).isEqualTo(GuestRound.STATUS_BEFORE_START);
		assertThat(response.card().rank()).isEqualTo(Deck.CARDS.getFirst().rank());
		assertThat(response.card().suit()).isEqualTo(Deck.CARDS.getFirst().suit());
		assertThat(Deck.CARDS).anyMatch(card -> card.rank().equals(response.card().rank())
				&& card.suit().equals(response.card().suit()));
	}

	@Test
	void openRejectsAnUnknownGuestToken() {
		when(sessions.findByToken("missing")).thenReturn(Optional.empty());
		when(platformSessions.findByToken("missing")).thenReturn(Optional.empty());
		GuestRoundService guestRounds = service("guest");

		assertThatThrownBy(() -> guestRounds.open("missing"))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.UNAUTHORIZED);
	}

	@Test
	void dealStopsWhenACardMatchesTheMiddleRank() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(session));
		when(random.nextInt(anyInt())).thenReturn(0);
		when(rounds.findFirstByTableKey(GuestRound.TABLE_KEY)).thenReturn(Optional.empty());
		GuestRound[] stored = new GuestRound[1];
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> {
			stored[0] = invocation.getArgument(0);
			return stored[0];
		});
		when(rounds.findById("AAAAAA")).thenAnswer(invocation -> Optional.ofNullable(stored[0]));

		GuestRoundService guestRounds = service("guest");
		GuestRoundResponse opened = guestRounds.open("token-1");
		ReflectionTestUtils.setField(stored[0], "bettingClosesAt", Instant.EPOCH);
		GuestRoundResponse dealt = guestRounds.deal("token-1", opened.roundId());
		GuestRoundResponse again = guestRounds.deal("token-1", opened.roundId());

		assertThat(dealt.status()).isEqualTo(GuestRound.STATUS_FINISHED);
		assertThat(dealt.dealtAt()).isEqualTo(Instant.EPOCH.plusMillis(GuestRound.DEAL_PAUSE_MS));
		assertThat(dealt.winner()).isIn(RoundDeal.ANDAR, RoundDeal.BAHAR);
		boolean red = "hearts".equals(dealt.card().suit()) || "diamonds".equals(dealt.card().suit());
		int lead = red ? dealt.bahar().size() : dealt.andar().size();
		int chase = red ? dealt.andar().size() : dealt.bahar().size();
		assertThat(lead).isPositive();
		assertThat(lead).isBetween(chase, chase + 1);
		GuestRoundResponse.Card last = RoundDeal.ANDAR.equals(dealt.winner())
				? dealt.andar().getLast()
				: dealt.bahar().getLast();
		assertThat(last.rank()).isEqualTo(dealt.card().rank());
		assertThat(dealt.andar()).noneMatch(card -> card.rank().equals(dealt.card().rank()) && card != last);
		assertThat(dealt.bahar()).noneMatch(card -> card.rank().equals(dealt.card().rank()) && card != last);
		assertThat(again.andar()).containsExactlyElementsOf(dealt.andar());
		assertThat(again.bahar()).containsExactlyElementsOf(dealt.bahar());
	}

	@Test
	void openStartsARoundForALivePlatformSession() {
		PlatformSession platform = new PlatformSession();
		ReflectionTestUtils.setField(platform, "id", "plat-1");
		platform.setUserId("user-9");
		when(sessions.findByToken("live-token")).thenReturn(Optional.empty());
		when(platformSessions.findByToken("live-token")).thenReturn(Optional.of(platform));
		when(random.nextInt(anyInt())).thenReturn(0);
		when(rounds.findFirstByTableKey(GuestRound.TABLE_KEY)).thenReturn(Optional.empty());
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> invocation.getArgument(0));

		GuestRoundResponse response = service("live").open("live-token");

		assertThat(response.status()).isEqualTo(GuestRound.STATUS_BEFORE_START);
		assertThat(response.roundId()).isEqualTo("AAAAAA");
		assertThat(response.card()).isNotNull();
	}

	@Test
	void liveModeRefusesAGuestToken() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(session));

		assertThatThrownBy(() -> service("live").open("token-1"))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.FORBIDDEN);
	}

	@Test
	void aSecondPlayerJoinsTheSameRound() {
		GameSession first = GameSession.start("player-1");
		first.setId("session-1");
		GameSession second = GameSession.start("player-2");
		second.setId("session-2");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(first));
		when(sessions.findByToken("token-2")).thenReturn(Optional.of(second));
		when(random.nextInt(anyInt())).thenReturn(0);
		AtomicReference<GuestRound> current = new AtomicReference<>();
		when(rounds.findFirstByTableKey(GuestRound.TABLE_KEY)).thenAnswer(invocation -> Optional.ofNullable(current.get()));
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> {
			GuestRound round = invocation.getArgument(0);
			if (GuestRound.TABLE_KEY.equals(round.getTableKey())) current.set(round);
			return round;
		});

		GuestRoundService guestRounds = service("guest");
		GuestRoundResponse opened = guestRounds.open("token-1");
		GuestRoundResponse joined = guestRounds.open("token-2");

		assertThat(joined.roundId()).isEqualTo(opened.roundId());
		assertThat(joined.status()).isEqualTo(GuestRound.STATUS_BEFORE_START);
		assertThat(joined.card()).isEqualTo(opened.card());
	}

	@Test
	void historyListsOnlyThisPlayersSettledBets() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(session));
		GuestRound won = GuestRound.beforeStart(session, new PlayingCard("7", "clubs"), "WON");
		won.finish(List.of(new GuestRound.CardFace("2", "hearts")), List.of(), "ANDAR");
		ReflectionTestUtils.setField(won, "createdAt", Instant.parse("2026-12-10T10:00:00Z"));
		GuestRound lost = GuestRound.beforeStart(session, new PlayingCard("K", "hearts"), "LOST");
		lost.finish(List.of(new GuestRound.CardFace("2", "clubs")), List.of(new GuestRound.CardFace("3", "spades")), "ANDAR");
		ReflectionTestUtils.setField(lost, "createdAt", Instant.parse("2026-12-10T11:00:00Z"));
		GuestRound open = GuestRound.beforeStart(session, new PlayingCard("A", "spades"), "OPEN");
		when(bets.findBySessionId("session-1")).thenReturn(List.of(
				bet("WON", "andar", "100"),
				bet("WON", "bahar", "10"),
				bet("LOST", "bahar", "10"),
				bet("OPEN", "andar", "50")));
		when(rounds.findAllById(org.mockito.ArgumentMatchers.any())).thenReturn(List.of(won, lost, open));

		List<BetHistoryEntry> history = service("guest").history("token-1");

		assertThat(history).containsExactly(
				new BetHistoryEntry("LOST", new BigDecimal("10.00"), new BigDecimal("0.00"), "LOST"),
				new BetHistoryEntry("WON", new BigDecimal("110.00"), new BigDecimal("190.00"), "WIN"));
	}

	private static PlacedBet bet(String roundId, String spotId, String amount) {
		PlacedBet bet = new PlacedBet();
		bet.setRoundId(roundId);
		bet.setSpotId(spotId);
		bet.setAmount(new BigDecimal(amount));
		return bet;
	}

}
