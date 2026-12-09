package com.oreng.andar_bahar.game;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

class RoundDealTest {

	@Test
	void stopsOnMatchingRankAndIgnoresSuit() {
		PlayingCard middle = new PlayingCard("7", "hearts");
		List<PlayingCard> shoe = List.of(
				new PlayingCard("2", "spades"),
				new PlayingCard("K", "clubs"),
				new PlayingCard("7", "diamonds"),
				new PlayingCard("7", "spades"),
				new PlayingCard("3", "hearts"));

		RoundDeal.Result result = RoundDeal.play(middle, shoe);

		assertThat(result.winner()).isEqualTo(RoundDeal.ANDAR);
		assertThat(result.andar()).containsExactly(
				new PlayingCard("2", "spades"),
				new PlayingCard("7", "diamonds"));
		assertThat(result.bahar()).containsExactly(new PlayingCard("K", "clubs"));
	}

	@Test
	void baharWinsWhenItsCardMatchesTheMiddleRank() {
		PlayingCard middle = new PlayingCard("A", "spades");
		List<PlayingCard> shoe = List.of(
				new PlayingCard("5", "hearts"),
				new PlayingCard("A", "clubs"));

		RoundDeal.Result result = RoundDeal.play(middle, shoe);

		assertThat(result.winner()).isEqualTo(RoundDeal.BAHAR);
		assertThat(result.andar()).containsExactly(new PlayingCard("5", "hearts"));
		assertThat(result.bahar()).containsExactly(new PlayingCard("A", "clubs"));
	}

}
