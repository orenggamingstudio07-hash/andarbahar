package com.oreng.andar_bahar.guest;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.config.PlayMode;

@RestController
@RequestMapping("/api/rounds")
public class GuestRoundController {

	private final GuestRoundService guestRounds;

	private final PlayMode playMode;

	public GuestRoundController(GuestRoundService guestRounds, PlayMode playMode) {
		this.guestRounds = guestRounds;
		this.playMode = playMode;
	}

	@PostMapping("/guest")
	@ResponseStatus(HttpStatus.CREATED)
	public GuestRoundResponse open(@RequestHeader(value = "Authorization", required = false) String authorization) {
		playMode.requireGuest();
		return guestRounds.open(bearerToken(authorization));
	}

	@PostMapping("/{roundId}/deal")
	public GuestRoundResponse deal(
			@PathVariable String roundId,
			@RequestHeader(value = "Authorization", required = false) String authorization) {
		playMode.requireGuest();
		return guestRounds.deal(bearerToken(authorization), roundId);
	}

	private static String bearerToken(String authorization) {
		if (authorization == null || !authorization.startsWith("Bearer ")) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		String token = authorization.substring("Bearer ".length()).trim();
		if (token.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
		}
		return token;
	}

}
