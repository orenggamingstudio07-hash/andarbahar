package com.oreng.andar_bahar.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class OperationsWalletClientTest {

	private MockRestServiceServer server;

	private OperationsWalletClient wallet;

	@BeforeEach
	void setUp() {
		RestClient.Builder builder = RestClient.builder().baseUrl("https://operations.oreng.in");
		server = MockRestServiceServer.bindTo(builder).build();
		wallet = new OperationsWalletClient(builder.build(), "test-internal-key");
	}

	@Test
	void balancePostsTheSessionTokenWithTheInternalKey() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/balance"))
				.andExpect(method(HttpMethod.POST))
				.andExpect(header("X-Internal-Key", "test-internal-key"))
				.andExpect(content().json("""
						{"token":"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62","partner_code":"ALPHA-TEST"}
						"""))
				.andRespond(withSuccess("{\"balance\":2500.50}", MediaType.APPLICATION_JSON));

		BigDecimal balance = wallet.balance("1e5e5ad8-a2b09164-b240b1f1-e1ef5c62", "ALPHA-TEST");

		assertThat(balance).isEqualByComparingTo("2500.50");
		server.verify();
	}

	@Test
	void balanceReadsTheFloatReturnedInMessage() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/balance"))
				.andRespond(withSuccess("{\"status\":true,\"message\":2500.50}", MediaType.APPLICATION_JSON));

		BigDecimal balance = wallet.balance("1e5e5ad8-a2b09164-b240b1f1-e1ef5c62", "ALPHA-TEST");

		assertThat(balance).isEqualByComparingTo("2500.50");
		server.verify();
	}

	@Test
	void invalidSessionIsClosedAndNotRetried() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/balance"))
				.andRespond(withStatus(HttpStatus.NOT_FOUND)
						.contentType(MediaType.APPLICATION_JSON)
						.body("{\"status\":false,\"message\":\"ERR-0011: Invalid session token.\"}"));

		assertThatThrownBy(() -> wallet.balance("1e5e5ad8-a2b09164-b240b1f1-e1ef5c62", "ALPHA-TEST"))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT);
		server.verify();
	}

	@Test
	void creditTransferSettlesARound() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/credit-transfer"))
				.andExpect(method(HttpMethod.POST))
				.andExpect(header("X-Internal-Key", "test-internal-key"))
				.andExpect(content().json("""
						{"token":"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62","partner_code":"ALPHA-TEST","gid":1001,"bet":10,"win":25,"game_type":"spin","tranid":"1001-rnd8841-1","ttype":1,"roundid":"rnd8841"}
						"""))
				.andRespond(withSuccess("{\"data\":{\"balance\":\"2515.00\"}}", MediaType.APPLICATION_JSON));

		BigDecimal balance = wallet.transfer(new OperationsWallet.CreditTransfer(
				"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
				"ALPHA-TEST",
				"1001",
				new BigDecimal("10.00"),
				new BigDecimal("25.00"),
				"spin",
				"1001-rnd8841-1",
				1,
				"rnd8841"));

		assertThat(balance).isEqualByComparingTo("2515.00");
		server.verify();
	}

	@Test
	void creditTransferReadsTheFloatReturnedInMessage() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/credit-transfer"))
				.andRespond(withSuccess("{\"status\":true,\"message\":2515}", MediaType.APPLICATION_JSON));

		BigDecimal balance = wallet.transfer(new OperationsWallet.CreditTransfer(
				"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
				"ALPHA-TEST",
				"1001",
				new BigDecimal("10.00"),
				new BigDecimal("25.00"),
				"spin",
				"1001-rnd8841-1",
				1,
				"rnd8841"));

		assertThat(balance).isEqualByComparingTo("2515");
		server.verify();
	}

	@Test
	void refundUsesTheSameTranIdWhenTheFirstCallTimesOut() {
		String refund = """
				{"token":"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62","gid":1001,"bet":10,"win":0,"game_type":"refund","ttype":2,"tranid":"1001-rnd8841-refund","roundid":"rnd8841"}
				""";
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/credit-transfer"))
				.andExpect(content().json(refund))
				.andRespond(withStatus(HttpStatus.BAD_GATEWAY).contentType(MediaType.APPLICATION_JSON).body("{\"code\":\"ERR-0020\"}"));
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/credit-transfer"))
				.andExpect(content().json(refund))
				.andRespond(withSuccess("{\"balance\":1000}", MediaType.APPLICATION_JSON));

		BigDecimal balance = wallet.transfer(new OperationsWallet.CreditTransfer(
				"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
				"ALPHA-TEST",
				"1001",
				new BigDecimal("10"),
				BigDecimal.ZERO,
				"refund",
				"1001-rnd8841-refund",
				2,
				"rnd8841"));

		assertThat(balance).isEqualByComparingTo("1000");
		server.verify();
	}

	@Test
	void businessRefusalDoesNotRetry() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/credit-transfer"))
				.andRespond(withStatus(HttpStatus.BAD_REQUEST)
						.contentType(MediaType.APPLICATION_JSON)
						.body("{\"status\":false,\"message\":\"insufficient balance\"}"));

		assertThatThrownBy(() -> wallet.transfer(new OperationsWallet.CreditTransfer(
				"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
				"ALPHA-TEST",
				"1001",
				new BigDecimal("10"),
				BigDecimal.ZERO,
				"bet",
				"1001-rnd8841-1",
				1,
				"rnd8841")))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getReason())
				.isEqualTo("insufficient balance");
		server.verify();
	}

	@Test
	void expiredSessionDoesNotRetry() {
		server.expect(requestTo("https://operations.oreng.in/api/v1/wallet/balance"))
				.andRespond(withStatus(HttpStatus.FORBIDDEN)
						.contentType(MediaType.APPLICATION_JSON)
						.body("{\"code\":\"ERR-0011\"}"));

		assertThatThrownBy(() -> wallet.balance("1e5e5ad8-a2b09164-b240b1f1-e1ef5c62", "ALPHA-TEST"))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT);
		server.verify();
	}

	@Test
	void missingKeyDoesNotCallOperations() {
		OperationsWalletClient unconfigured = new OperationsWalletClient(
				RestClient.builder().baseUrl("https://operations.oreng.in").build(),
				" ");

		assertThatThrownBy(() -> unconfigured.balance("token", "ALPHA-TEST"))
				.isInstanceOf(ResponseStatusException.class);
	}

}
