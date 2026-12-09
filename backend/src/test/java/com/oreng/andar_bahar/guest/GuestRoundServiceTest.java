package com.oreng.andar_bahar.guest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Random;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.game.Deck;
import com.oreng.andar_bahar.game.RoundDeal;

@ExtendWith(MockitoExtension.class)
class GuestRoundServiceTest {

	@Mock
	private GameSessionRepository sessions;

	@Mock
	private GuestRoundRepository rounds;

	@Mock
	private Random random;

	@Test
	void openDrawsADeckCardAndKeepsTheRoundBeforeStart() {
		GameSession session = GameSession.start("player-1");
		session.setId("session-1");
		when(sessions.findByToken("token-1")).thenReturn(Optional.of(session));
		when(random.nextInt(anyInt())).thenReturn(0);
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> invocation.getArgument(0));

		GuestRoundService guestRounds = new GuestRoundService(sessions, rounds, random);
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
		GuestRoundService guestRounds = new GuestRoundService(sessions, rounds, random);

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
		GuestRound[] stored = new GuestRound[1];
		when(rounds.save(any(GuestRound.class))).thenAnswer(invocation -> {
			stored[0] = invocation.getArgument(0);
			return stored[0];
		});
		when(rounds.findById("AAAAAA")).thenAnswer(invocation -> Optional.ofNullable(stored[0]));

		GuestRoundService guestRounds = new GuestRoundService(sessions, rounds, random);
		GuestRoundResponse opened = guestRounds.open("token-1");
		GuestRoundResponse dealt = guestRounds.deal("token-1", opened.roundId());
		GuestRoundResponse again = guestRounds.deal("token-1", opened.roundId());

		assertThat(dealt.status()).isEqualTo(GuestRound.STATUS_FINISHED);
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

}
