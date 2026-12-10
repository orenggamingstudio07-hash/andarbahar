package com.oreng.andar_bahar.guest;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.oreng.andar_bahar.config.PlayMode;

@RestController
@RequestMapping("/api/sessions")
public class GuestSessionController {

	private final GuestSessionService guestSessions;

	private final PlayMode playMode;

	public GuestSessionController(GuestSessionService guestSessions, PlayMode playMode) {
		this.guestSessions = guestSessions;
		this.playMode = playMode;
	}

	@PostMapping("/guest")
	@ResponseStatus(HttpStatus.CREATED)
	public GuestSessionResponse startGuest() {
		playMode.requireGuest();
		return guestSessions.start();
	}

}
