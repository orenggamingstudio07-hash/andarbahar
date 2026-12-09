package com.oreng.andar_bahar.guest;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.game.Deck;
import com.oreng.andar_bahar.game.PlayingCard;
import com.oreng.andar_bahar.game.RoundDeal;

@Service
public class GuestRoundService {

	private static final char[] ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();

	private static final int ROUND_ID_LENGTH = 6;

	private final GameSessionRepository sessions;

	private final GuestRoundRepository rounds;

	private final Random random;

	@Autowired
	public GuestRoundService(GameSessionRepository sessions, GuestRoundRepository rounds) {
		this(sessions, rounds, new SecureRandom());
	}

	GuestRoundService(GameSessionRepository sessions, GuestRoundRepository rounds, Random random) {
		this.sessions = sessions;
		this.rounds = rounds;
		this.random = random;
	}

	public GuestRoundResponse open(String token) {
		GameSession session = requireSession(token);
		PlayingCard card = Deck.draw(random);
		DuplicateKeyException lastConflict = null;
		for (int attempt = 0; attempt < 5; attempt++) {
			GuestRound round = GuestRound.beforeStart(session, card, nextRoundId());
			try {
				return GuestRoundResponse.from(rounds.save(round));
			} catch (DuplicateKeyException ex) {
				lastConflict = ex;
			}
		}
		throw lastConflict;
	}

	public GuestRoundResponse deal(String token, String roundId) {
		GameSession session = requireSession(token);
		GuestRound round = rounds.findById(roundId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
		if (!session.getId().equals(round.getSessionId())) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND);
		}
		if (GuestRound.STATUS_FINISHED.equals(round.getStatus())) {
			return GuestRoundResponse.from(round);
		}
		PlayingCard middle = new PlayingCard(round.getRank(), round.getSuit());
		List<PlayingCard> shoe = new ArrayList<>(Deck.without(middle));
		Collections.shuffle(shoe, random);
		RoundDeal.Result result = RoundDeal.play(middle, shoe);
		round.finish(faces(result.andar()), faces(result.bahar()), result.winner());
		return GuestRoundResponse.from(rounds.save(round));
	}

	private GameSession requireSession(String token) {
		if (token == null || token.isBlank()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		return sessions.findByToken(token)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
	}

	private static List<GuestRound.CardFace> faces(List<PlayingCard> cards) {
		return cards.stream().map(card -> new GuestRound.CardFace(card.rank(), card.suit())).toList();
	}

	private String nextRoundId() {
		char[] chars = new char[ROUND_ID_LENGTH];
		for (int i = 0; i < chars.length; i++) {
			chars[i] = ALPHABET[random.nextInt(ALPHABET.length)];
		}
		return new String(chars);
	}

}
