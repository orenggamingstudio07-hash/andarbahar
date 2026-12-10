package com.oreng.andar_bahar.guest;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import com.oreng.andar_bahar.config.PlayMode;
import com.oreng.andar_bahar.config.SecurityConfig;

@WebMvcTest(GuestRoundController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class GuestRoundControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private GuestRoundService guestRounds;

	@MockitoBean
	private PlayMode playMode;

	@Test
	void guestRoundReturnsIdAndWindowCardBeforeStart() throws Exception {
		when(guestRounds.open("token-1")).thenReturn(new GuestRoundResponse(
				"A7K2M9",
				"BEFORE_START",
				new GuestRoundResponse.Card("7", "clubs")));

		mockMvc.perform(post("/api/rounds/guest").header("Authorization", "Bearer token-1"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.roundId").value("A7K2M9"))
				.andExpect(jsonPath("$.status").value("BEFORE_START"))
				.andExpect(jsonPath("$.card.rank").value("7"))
				.andExpect(jsonPath("$.card.suit").value("clubs"));
	}

	@Test
	void guestRoundDealsUntilTheMiddleRankMatches() throws Exception {
		when(guestRounds.deal("token-1", "A7K2M9")).thenReturn(new GuestRoundResponse(
				"A7K2M9",
				"FINISHED",
				new GuestRoundResponse.Card("7", "clubs"),
				java.util.List.of(
						new GuestRoundResponse.Card("2", "spades"),
						new GuestRoundResponse.Card("7", "diamonds")),
				java.util.List.of(new GuestRoundResponse.Card("K", "hearts")),
				"ANDAR"));

		mockMvc.perform(post("/api/rounds/A7K2M9/deal").header("Authorization", "Bearer token-1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("FINISHED"))
				.andExpect(jsonPath("$.winner").value("ANDAR"))
				.andExpect(jsonPath("$.andar[1].rank").value("7"))
				.andExpect(jsonPath("$.bahar[0].rank").value("K"));
	}

	@Test
	void guestRoundRequiresTheGuestToken() throws Exception {
		mockMvc.perform(post("/api/rounds/guest"))
				.andExpect(status().isUnauthorized());
	}

}
