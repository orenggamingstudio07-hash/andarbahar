package com.oreng.andar_bahar.config;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mode")
public class PlayModeController {

	private final PlayMode playMode;

	public PlayModeController(PlayMode playMode) {
		this.playMode = playMode;
	}

	@GetMapping
	public Map<String, Object> current() {
		return Map.of(
				"mode", playMode.mode(),
				"guestSessions", playMode.guestSessionsEnabled(),
				"live", playMode.live());
	}

}
