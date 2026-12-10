package com.oreng.andar_bahar.config;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.oreng.andar_bahar.bet.BetPlacementService;

@RestController
@RequestMapping("/api/mode")
public class PlayModeController {

	private final PlayMode playMode;

	private final BetPlacementService bets;

	public PlayModeController(PlayMode playMode, BetPlacementService bets) {
		this.playMode = playMode;
		this.bets = bets;
	}

	@GetMapping
	public Map<String, Object> current() {
		return Map.of(
				"mode", playMode.mode(),
				"guestSessions", playMode.guestSessionsEnabled(),
				"live", playMode.live(),
				"roundBetLimit", bets.roundLimit());
	}

}
