package com.oreng.andar_bahar.game;

import java.util.ArrayList;
import java.util.List;

public final class RoundDeal {

	public static final String ANDAR = "ANDAR";

	public static final String BAHAR = "BAHAR";

	private RoundDeal() {
	}

	public record Result(List<PlayingCard> andar, List<PlayingCard> bahar, String winner) {
	}

	public static Result play(PlayingCard middle, List<PlayingCard> shoe) {
		List<PlayingCard> andar = new ArrayList<>();
		List<PlayingCard> bahar = new ArrayList<>();
		boolean toAndar = !isRed(middle.suit());
		for (PlayingCard card : shoe) {
			if (toAndar) {
				andar.add(card);
			} else {
				bahar.add(card);
			}
			if (card.rank().equals(middle.rank())) {
				return new Result(List.copyOf(andar), List.copyOf(bahar), toAndar ? ANDAR : BAHAR);
			}
			toAndar = !toAndar;
		}
		throw new IllegalStateException("The shoe ended before a rank matched the middle card");
	}

	private static boolean isRed(String suit) {
		return "hearts".equals(suit) || "diamonds".equals(suit);
	}

}
