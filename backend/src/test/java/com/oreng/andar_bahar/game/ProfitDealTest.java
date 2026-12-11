package com.oreng.andar_bahar.game;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;

import org.junit.jupiter.api.Test;

class ProfitDealTest {

	private final PlayingCard middle = new PlayingCard("A", "spades");

	@Test
	void positivePercentKeepsTheStakeWhenOnlyTheOtherSideWasBet() {
		RoundDeal.Result result = deal(Map.of("bahar", new BigDecimal("10")), new BigDecimal("50"));

		assertThat(result.winner()).isEqualTo(RoundDeal.ANDAR);
		assertThat(credit(result, Map.of("bahar", new BigDecimal("10")))).isEqualByComparingTo("0.00");
	}

	@Test
	void negativePercentPaysTheSideThatWasBet() {
		Map<String, BigDecimal> stakes = Map.of("bahar", new BigDecimal("10"));
		RoundDeal.Result result = deal(stakes, new BigDecimal("-50"));

		assertThat(result.winner()).isEqualTo(RoundDeal.BAHAR);
		assertThat(credit(result, stakes)).isEqualByComparingTo("20.00");
	}

	@Test
	void zeroPercentPicksTheDealClosestToBreakingEven() {
		Map<String, BigDecimal> stakes = Map.of(
				"andar", new BigDecimal("10"),
				"bahar", new BigDecimal("10"));
		RoundDeal.Result result = deal(stakes, BigDecimal.ZERO);

		assertThat(result.winner()).isEqualTo(RoundDeal.BAHAR);
		assertThat(credit(result, stakes)).isEqualByComparingTo("20.00");
	}

	@Test
	void aHighPercentAvoidsAPayingFirstThree() {
		Map<String, BigDecimal> stakes = Map.of("first-3", new BigDecimal("10"));
		RoundDeal.Result result = deal(stakes, new BigDecimal("100"));

		assertThat(credit(result, stakes)).isEqualByComparingTo("0.00");
	}

	@Test
	void noBetsStillDealsAFullShoe() {
		List<PlayingCard> shoe = ProfitDeal.shoe(middle, Map.of(), BigDecimal.ZERO, new Random(1));
		RoundDeal.Result result = RoundDeal.play(middle, shoe);

		assertThat(shoe).hasSize(Deck.CARDS.size() - 1);
		assertThat(new HashSet<>(shoe)).hasSize(shoe.size());
		assertThat(shoe).doesNotContain(middle);
		assertThat(result.winner()).isIn(RoundDeal.ANDAR, RoundDeal.BAHAR);
	}

	private RoundDeal.Result deal(Map<String, BigDecimal> stakes, BigDecimal percent) {
		List<PlayingCard> shoe = ProfitDeal.shoe(middle, stakes, percent, new Random(1));
		return RoundDeal.play(middle, shoe);
	}

	private BigDecimal credit(RoundDeal.Result result, Map<String, BigDecimal> stakes) {
		return BetPayout.credit(
				middle.rank(),
				middle.suit(),
				result.winner(),
				result.andar(),
				result.bahar(),
				stakes);
	}

}
