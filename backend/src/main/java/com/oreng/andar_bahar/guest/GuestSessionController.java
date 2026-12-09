package com.oreng.andar_bahar.guest;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sessions")
public class GuestSessionController {

	private final GuestSessionService guestSessions;

	public GuestSessionController(GuestSessionService guestSessions) {
		this.guestSessions = guestSessions;
	}

	@PostMapping("/guest")
	@ResponseStatus(HttpStatus.CREATED)
	public GuestSessionResponse startGuest() {
		return guestSessions.start();
	}

}
