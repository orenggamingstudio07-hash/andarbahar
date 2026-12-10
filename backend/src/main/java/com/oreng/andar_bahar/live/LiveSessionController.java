package com.oreng.andar_bahar.live;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.oreng.andar_bahar.config.PlayMode;

@RestController
@RequestMapping("/api/sessions")
public class LiveSessionController {

	private final LiveSessionService liveSessions;

	private final PlayMode playMode;

	public LiveSessionController(LiveSessionService liveSessions, PlayMode playMode) {
		this.liveSessions = liveSessions;
		this.playMode = playMode;
	}

	@PostMapping("/live")
	@ResponseStatus(HttpStatus.CREATED)
	public LiveSessionResponse start(@RequestBody LiveLaunchRequest request) {
		playMode.requireLive();
		return liveSessions.start(request);
	}

}
