package com.oreng.andar_bahar.game;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

class BetPayoutTest {

	@Test
	void blackMiddlePaysAndarAtPointNineAndAMatchingFirstCard() {
		BigDecimal credit = BetPayout.credit(
				"7",
				"spades",
				"ANDAR",
				List.of(new PlayingCard("7", "hearts")),
				List.of(),
				Map.of(
						"andar", new BigDecimal("100"),
						"bahar", new BigDecimal("100"),
						"first-andar", new BigDecimal("10"),
						"first-bahar", new BigDecimal("10")));

		assertThat(credit).isEqualByComparingTo("350.00");
	}

	@Test
	void redMiddlePaysTheQuotedSideFirstCardAndRange() {
		BigDecimal credit = BetPayout.credit(
				"K",
				"hearts",
				"BAHAR",
				List.of(new PlayingCard("2", "clubs")),
				List.of(new PlayingCard("K", "spades")),
				Map.of(
						"bahar", new BigDecimal("10"),
						"first-bahar", new BigDecimal("10"),
						"1-5", new BigDecimal("10")));

		assertThat(credit).isEqualByComparingTo("213.00");
	}

	@Test
	void cardCountUsesOnlyTheMatchingRange() {
		BigDecimal credit = BetPayout.credit(
				"9",
				"clubs",
				"BAHAR",
				java.util.Collections.nCopies(8, new PlayingCard("2", "hearts")),
				java.util.Collections.nCopies(8, new PlayingCard("3", "diamonds")),
				Map.of("16-20", new BigDecimal("10"), "11-15", new BigDecimal("10")));

		assertThat(credit).isEqualByComparingTo("72.00");
	}

	@Test
	void aLosingStakeCreditsNothing() {
		BigDecimal credit = BetPayout.credit(
				"K",
				"hearts",
				"ANDAR",
				List.of(new PlayingCard("2", "clubs")),
				List.of(new PlayingCard("3", "spades")),
				Map.of("bahar", new BigDecimal("10")));

		assertThat(credit).isEqualByComparingTo("0.00");
	}

}
