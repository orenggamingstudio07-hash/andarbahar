package com.oreng.andar_bahar.live;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.config.SecurityConfig;

@WebMvcTest(LiveSessionController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class LiveSessionControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private LiveSessionService liveSessions;

	@MockitoBean
	private PlayMode playMode;

	@Test
	void liveLaunchReturnsThePlatformPlayer() throws Exception {
		when(liveSessions.start(org.mockito.ArgumentMatchers.any())).thenReturn(new LiveSessionResponse(
				"session-1",
				"LIVE",
				new LiveSessionResponse.PlayerProfile("player-9", "Asha", false),
				new LiveSessionResponse.WalletBalance(null, "INR"),
				"en",
				"https://lobby.example/home",
				"ALPHA-TEST",
				"game-1",
				"ANDAR_BAHAR"));

		mockMvc.perform(post("/api/sessions/live")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"token":"launch-token","partnerCode":"ALPHA-TEST","gid":"game-1","gameCode":"ANDAR_BAHAR","username":"Asha"}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.status").value("LIVE"))
				.andExpect(jsonPath("$.player.name").value("Asha"))
				.andExpect(jsonPath("$.player.guest").value(false))
				.andExpect(jsonPath("$.token").doesNotExist())
				.andExpect(jsonPath("$.wallet.currency").value("INR"))
				.andExpect(jsonPath("$.closeUrl").value("https://lobby.example/home"));
	}

	@Test
	void guestModeRejectsLiveLaunch() throws Exception {
		doThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Live mode is off"))
				.when(playMode)
				.requireLive();

		mockMvc.perform(post("/api/sessions/live")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"token":"launch-token","partnerCode":"ALPHA-TEST","gid":"game-1","gameCode":"ANDAR_BAHAR","username":"Asha"}
								"""))
				.andExpect(status().isForbidden());
	}

}
