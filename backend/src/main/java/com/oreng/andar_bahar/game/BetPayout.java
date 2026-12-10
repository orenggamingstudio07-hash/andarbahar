package com.oreng.andar_bahar.game;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

public final class BetPayout {

	private static final BigDecimal HUNDRED = new BigDecimal("100");

	private BetPayout() {
	}

	public static BigDecimal credit(
			String middleRank,
			String middleSuit,
			String winner,
			List<PlayingCard> andar,
			List<PlayingCard> bahar,
			Map<String, BigDecimal> stakes) {
		if (middleRank == null || middleSuit == null || winner == null || stakes == null || stakes.isEmpty()) {
			return money(0);
		}
		boolean red = isRed(middleSuit);
		long paise = 0;
		if ("ANDAR".equals(winner)) paise += returnedPaise(stakes.get("andar"), red ? "1" : "0.9");
		if ("BAHAR".equals(winner)) paise += returnedPaise(stakes.get("bahar"), red ? "0.9" : "1");
		PlayingCard firstAndar = first(andar);
		PlayingCard firstBahar = first(bahar);
		if (firstAndar != null && middleRank.equals(firstAndar.rank())) {
			paise += returnedPaise(stakes.get("first-andar"), red ? "15.5" : "15");
		}
		if (firstBahar != null && middleRank.equals(firstBahar.rank())) {
			paise += returnedPaise(stakes.get("first-bahar"), red ? "15" : "15.5");
		}
		paise += returnedPaise(stakes.get("first-3"), firstThreeOdds(middleRank, middleSuit, firstAndar, firstBahar));
		int count = (andar == null ? 0 : andar.size()) + (bahar == null ? 0 : bahar.size());
		String rangeOdds = rangeOdds(count);
		if (rangeOdds != null) paise += returnedPaise(stakes.get(rangeId(count)), rangeOdds);
		return money(paise);
	}

	private static PlayingCard first(List<PlayingCard> cards) {
		return cards == null || cards.isEmpty() ? null : cards.getFirst();
	}

	private static boolean isRed(String suit) {
		return "hearts".equals(suit) || "diamonds".equals(suit);
	}

	static String firstThreeOdds(String middleRank, String middleSuit, PlayingCard firstAndar, PlayingCard firstBahar) {
		if (firstAndar == null || firstBahar == null) return "0";
		boolean straight = isStraight(middleRank, firstAndar.rank(), firstBahar.rank());
		boolean flush = middleSuit.equals(firstAndar.suit()) && middleSuit.equals(firstBahar.suit());
		if (straight && flush) return "120";
		if (straight) return "8";
		if (flush) return "5";
		return "0";
	}

	private static boolean isStraight(String... ranks) {
		int[] values = new int[ranks.length];
		for (int i = 0; i < ranks.length; i++) {
			values[i] = rankValue(ranks[i]);
			if (values[i] == 0) return false;
		}
		java.util.Arrays.sort(values);
		if (values[0] == values[1] || values[1] == values[2]) return false;
		if (values[2] - values[0] == 2 && values[1] - values[0] == 1) return true;
		boolean hasAce = false;
		for (int value : values) {
			if (value == 1) hasAce = true;
		}
		if (!hasAce) return false;
		int[] high = new int[values.length];
		for (int i = 0; i < values.length; i++) high[i] = values[i] == 1 ? 14 : values[i];
		java.util.Arrays.sort(high);
		return high[2] - high[0] == 2 && high[1] - high[0] == 1;
	}

	private static int rankValue(String rank) {
		return switch (rank == null ? "" : rank) {
			case "A" -> 1;
			case "2" -> 2;
			case "3" -> 3;
			case "4" -> 4;
			case "5" -> 5;
			case "6" -> 6;
			case "7" -> 7;
			case "8" -> 8;
			case "9" -> 9;
			case "10" -> 10;
			case "J" -> 11;
			case "Q" -> 12;
			case "K" -> 13;
			default -> 0;
		};
	}

	private static String rangeId(int count) {
		if (count <= 5) return "1-5";
		if (count <= 10) return "6-10";
		if (count <= 15) return "11-15";
		if (count <= 20) return "16-20";
		if (count <= 25) return "21-25";
		if (count <= 30) return "26-30";
		if (count <= 35) return "31-35";
		if (count <= 40) return "36-40";
		return "41-plus";
	}

	private static String rangeOdds(int count) {
		if (count < 1) return null;
		if (count <= 5) return "2.4";
		if (count <= 10) return "3.25";
		if (count <= 15) return "4.4";
		if (count <= 20) return "6.2";
		if (count <= 25) return "9";
		if (count <= 30) return "13.9";
		if (count <= 35) return "23.5";
		if (count <= 40) return "47";
		return "114";
	}

	private static long returnedPaise(BigDecimal stake, String oddsText) {
		if (stake == null) return 0;
		long stakePaise = stake.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();
		BigDecimal odds = new BigDecimal(oddsText);
		if (stakePaise <= 0 || odds.signum() <= 0) return 0;
		long oddsHundredths = odds.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();
		long profitPaise = BigDecimal.valueOf(stakePaise)
				.multiply(BigDecimal.valueOf(oddsHundredths))
				.divide(HUNDRED, 0, RoundingMode.HALF_UP)
				.longValue();
		return stakePaise + profitPaise;
	}

	private static BigDecimal money(long paise) {
		return BigDecimal.valueOf(paise).movePointLeft(2).setScale(2, RoundingMode.HALF_UP);
	}

}
