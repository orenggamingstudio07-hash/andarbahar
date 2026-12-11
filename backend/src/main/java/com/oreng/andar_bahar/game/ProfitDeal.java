package com.oreng.andar_bahar.game;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Picks a shoe whose payout is as close as possible to the configured house margin.
 * A positive percent keeps that share of the stakes. A negative percent pays players
 * that share on top of the stakes.
 */
public final class ProfitDeal {

	private static final BigDecimal HUNDRED = new BigDecimal("100");

	private ProfitDeal() {
	}

	public static List<PlayingCard> shoe(
			PlayingCard middle,
			Map<String, BigDecimal> stakes,
			BigDecimal profitPercent,
			Random random) {
		List<PlayingCard> deck = new ArrayList<>(Deck.without(middle));
		if (middle == null || random == null || profitPercent == null || !hasStake(stakes)) {
			Collections.shuffle(deck, random);
			return deck;
		}
		return build(middle, choose(middle, stakes, profitPercent, random), random);
	}

	private record Opening(PlayingCard first, PlayingCard second) {
	}

	private record Choice(int matchAt, String firstThreeOdds) {
	}

	private static Choice choose(
			PlayingCard middle,
			Map<String, BigDecimal> stakes,
			BigDecimal profitPercent,
			Random random) {
		long totalPaise = totalPaise(stakes);
		long targetPaise = BigDecimal.valueOf(totalPaise)
				.multiply(profitPercent)
				.divide(HUNDRED, 0, RoundingMode.HALF_UP)
				.longValue();
		boolean keepAtLeast = profitPercent.signum() >= 0;
		Map<String, Opening> openings = onePerOdds(middle);
		List<Choice> meeting = new ArrayList<>();
		long meetingDistance = Long.MAX_VALUE;
		List<Choice> closest = new ArrayList<>();
		long closestDistance = Long.MAX_VALUE;
		int lastMatch = nonMatching(middle).size();
		for (int matchAt = 0; matchAt <= lastMatch; matchAt++) {
			List<String> tiers = matchAt < 2 ? List.of("") : List.copyOf(openings.keySet());
			for (String odds : tiers) {
				Opening opening = odds.isEmpty() ? null : openings.get(odds);
				long profit = totalPaise - creditPaise(middle, preview(middle, matchAt, opening), stakes);
				long distance = Math.abs(profit - targetPaise);
				Choice choice = new Choice(matchAt, odds.isEmpty() ? null : odds);
				if (distance < closestDistance) {
					closestDistance = distance;
					closest.clear();
				}
				if (distance == closestDistance) closest.add(choice);
				boolean meets = keepAtLeast ? profit >= targetPaise : profit <= targetPaise;
				if (!meets) continue;
				if (distance < meetingDistance) {
					meetingDistance = distance;
					meeting.clear();
				}
				if (distance == meetingDistance) meeting.add(choice);
			}
		}
		List<Choice> pool = meeting.isEmpty() ? closest : meeting;
		return pool.get(random.nextInt(pool.size()));
	}

	private static List<PlayingCard> build(PlayingCard middle, Choice choice, Random random) {
		List<PlayingCard> matches = new ArrayList<>(matching(middle));
		List<PlayingCard> others = new ArrayList<>(nonMatching(middle));
		Collections.shuffle(matches, random);
		Collections.shuffle(others, random);
		List<PlayingCard> shoe = new ArrayList<>(Deck.CARDS.size() - 1);
		if (choice.matchAt() == 0) {
			shoe.add(matches.removeFirst());
		} else if (choice.matchAt() == 1) {
			shoe.add(others.removeFirst());
			shoe.add(matches.removeFirst());
		} else {
			Opening opening = anyOpening(middle, choice.firstThreeOdds(), random);
			shoe.add(opening.first());
			shoe.add(opening.second());
			others.remove(opening.first());
			others.remove(opening.second());
			for (int i = 2; i < choice.matchAt(); i++) shoe.add(others.removeFirst());
			shoe.add(matches.removeFirst());
		}
		List<PlayingCard> rest = new ArrayList<>(matches.size() + others.size());
		rest.addAll(matches);
		rest.addAll(others);
		Collections.shuffle(rest, random);
		shoe.addAll(rest);
		return shoe;
	}

	private static List<PlayingCard> preview(PlayingCard middle, int matchAt, Opening opening) {
		List<PlayingCard> matches = matching(middle);
		List<PlayingCard> others = new ArrayList<>(nonMatching(middle));
		List<PlayingCard> shoe = new ArrayList<>();
		if (matchAt == 0) {
			shoe.add(matches.getFirst());
			return shoe;
		}
		if (matchAt == 1) {
			shoe.add(others.getFirst());
			shoe.add(matches.getFirst());
			return shoe;
		}
		shoe.add(opening.first());
		shoe.add(opening.second());
		others.remove(opening.first());
		others.remove(opening.second());
		for (int i = 2; i < matchAt; i++) shoe.add(others.get(i - 2));
		shoe.add(matches.getFirst());
		return shoe;
	}

	private static long creditPaise(PlayingCard middle, List<PlayingCard> shoe, Map<String, BigDecimal> stakes) {
		RoundDeal.Result result = RoundDeal.play(middle, shoe);
		return BetPayout.credit(
				middle.rank(),
				middle.suit(),
				result.winner(),
				result.andar(),
				result.bahar(),
				stakes)
				.movePointRight(2)
				.setScale(0, RoundingMode.HALF_UP)
				.longValue();
	}

	private static Map<String, Opening> onePerOdds(PlayingCard middle) {
		Map<String, Opening> found = new LinkedHashMap<>();
		List<PlayingCard> pool = nonMatching(middle);
		boolean firstAndar = !isRed(middle.suit());
		for (PlayingCard first : pool) {
			for (PlayingCard second : pool) {
				if (first.equals(second)) continue;
				PlayingCard andar = firstAndar ? first : second;
				PlayingCard bahar = firstAndar ? second : first;
				String odds = BetPayout.firstThreeOdds(middle.rank(), middle.suit(), andar, bahar);
				found.putIfAbsent(odds, new Opening(first, second));
			}
		}
		return found;
	}

	private static Opening anyOpening(PlayingCard middle, String odds, Random random) {
		List<Opening> found = new ArrayList<>();
		List<PlayingCard> pool = nonMatching(middle);
		boolean firstAndar = !isRed(middle.suit());
		for (PlayingCard first : pool) {
			for (PlayingCard second : pool) {
				if (first.equals(second)) continue;
				PlayingCard andar = firstAndar ? first : second;
				PlayingCard bahar = firstAndar ? second : first;
				if (odds.equals(BetPayout.firstThreeOdds(middle.rank(), middle.suit(), andar, bahar))) {
					found.add(new Opening(first, second));
				}
			}
		}
		return found.get(random.nextInt(found.size()));
	}

	private static boolean hasStake(Map<String, BigDecimal> stakes) {
		if (stakes == null || stakes.isEmpty()) return false;
		for (BigDecimal amount : stakes.values()) {
			if (amount != null && amount.signum() > 0) return true;
		}
		return false;
	}

	private static long totalPaise(Map<String, BigDecimal> stakes) {
		long total = 0;
		for (BigDecimal amount : stakes.values()) {
			if (amount == null || amount.signum() <= 0) continue;
			total += amount.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();
		}
		return total;
	}

	private static List<PlayingCard> matching(PlayingCard middle) {
		return Deck.CARDS.stream()
				.filter(card -> middle.rank().equals(card.rank()) && !card.equals(middle))
				.toList();
	}

	private static List<PlayingCard> nonMatching(PlayingCard middle) {
		return Deck.CARDS.stream()
				.filter(card -> !middle.rank().equals(card.rank()))
				.toList();
	}

	private static boolean isRed(String suit) {
		return "hearts".equals(suit) || "diamonds".equals(suit);
	}

}
