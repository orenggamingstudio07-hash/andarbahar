package com.oreng.andar_bahar.guest;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/rounds")
public class GuestRoundController {

	private final GuestRoundService guestRounds;

	public GuestRoundController(GuestRoundService guestRounds) {
		this.guestRounds = guestRounds;
	}

	@GetMapping("/current")
	public GuestRoundResponse current(@RequestHeader(value = "Authorization", required = false) String authorization) {
		return guestRounds.open(bearerToken(authorization));
	}

	@GetMapping("/history")
	public List<RoundHistoryEntry> history(
			@RequestHeader(value = "Authorization", required = false) String authorization) {
		return guestRounds.history(bearerToken(authorization));
	}

	@PostMapping("/guest")
	@ResponseStatus(HttpStatus.CREATED)
	public GuestRoundResponse open(@RequestHeader(value = "Authorization", required = false) String authorization) {
		return guestRounds.open(bearerToken(authorization));
	}

	@PostMapping("/{roundId}/deal")
	public GuestRoundResponse deal(
			@PathVariable String roundId,
			@RequestHeader(value = "Authorization", required = false) String authorization) {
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
