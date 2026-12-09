package com.oreng.andar_bahar.game;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class Deck {

	public static final List<String> SUITS = List.of("spades", "hearts", "diamonds", "clubs");

	public static final List<String> RANKS = List.of("A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K");

	public static final List<PlayingCard> CARDS = create();

	private Deck() {
	}

	public static PlayingCard draw(Random random) {
		return CARDS.get(random.nextInt(CARDS.size()));
	}

	public static List<PlayingCard> without(PlayingCard card) {
		return CARDS.stream().filter(candidate -> !candidate.equals(card)).toList();
	}

	private static List<PlayingCard> create() {
		List<PlayingCard> cards = new ArrayList<>(SUITS.size() * RANKS.size());
		for (String suit : SUITS) {
			for (String rank : RANKS) {
				cards.add(new PlayingCard(rank, suit));
			}
		}
		return List.copyOf(cards);
	}

}
