package com.oreng.andar_bahar.guest;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.config.SecurityConfig;

@WebMvcTest(GuestSessionController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class GuestSessionControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private GuestSessionService guestSessions;

	@MockitoBean
	private PlayMode playMode;

	@Test
	void guestSessionReturnsProfileAndOpeningWallet() throws Exception {
		when(guestSessions.start()).thenReturn(new GuestSessionResponse(
				"session-1",
				"token-1",
				"STARTED",
				new GuestSessionResponse.PlayerProfile("player-1", "Guest", true),
				new GuestSessionResponse.WalletBalance(new BigDecimal("10000.00"), "INR")));

		mockMvc.perform(post("/api/sessions/guest"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.sessionId").value("session-1"))
				.andExpect(jsonPath("$.token").value("token-1"))
				.andExpect(jsonPath("$.status").value("STARTED"))
				.andExpect(jsonPath("$.player.name").value("Guest"))
				.andExpect(jsonPath("$.player.guest").value(true))
				.andExpect(jsonPath("$.wallet.balance").value(10000.00))
				.andExpect(jsonPath("$.wallet.currency").value("INR"));
	}

	@Test
	void liveModeRejectsGuestSession() throws Exception {
		doThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Guest sessions are off"))
				.when(playMode)
				.requireGuest();

		mockMvc.perform(post("/api/sessions/guest"))
				.andExpect(status().isForbidden());
	}

}
