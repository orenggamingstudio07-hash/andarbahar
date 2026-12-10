package com.oreng.andar_bahar.live;

import java.math.BigDecimal;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

@Component
public class OperationsWalletClient implements OperationsWallet {

	private final RestClient http;

	private final JsonMapper mapper;

	private final String internalKey;

	@Autowired
	public OperationsWalletClient(
			@Value("${operations.base-url:https://operations.oreng.in}") String baseUrl,
			@Value("${operations.internal-key:}") String internalKey) {
		SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
		factory.setConnectTimeout(Duration.ofSeconds(5));
		factory.setReadTimeout(Duration.ofSeconds(10));
		String root = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
		this.http = RestClient.builder().baseUrl(root).requestFactory(factory).build();
		this.mapper = new JsonMapper();
		this.internalKey = internalKey == null ? "" : internalKey.trim();
	}

	OperationsWalletClient(RestClient http, String internalKey) {
		this.http = http;
		this.mapper = new JsonMapper();
		this.internalKey = internalKey == null ? "" : internalKey.trim();
	}

	@Override
	public BigDecimal balance(String token, String partnerCode) {
		ObjectNode body = mapper.createObjectNode();
		body.put("token", token);
		body.put("partner_code", partnerCode);
		return readBalance(post("/api/v1/wallet/balance", body));
	}

	@Override
	public BigDecimal transfer(CreditTransfer transfer) {
		ObjectNode body = mapper.createObjectNode();
		body.put("token", transfer.token());
		body.put("partner_code", transfer.partnerCode());
		putGid(body, transfer.gid());
		body.put("bet", transfer.bet());
		body.put("win", transfer.win());
		body.put("game_type", transfer.gameType());
		body.put("tranid", transfer.tranId());
		body.put("ttype", transfer.ttype());
		body.put("roundid", transfer.roundId());
		JsonNode response = post("/api/v1/wallet/credit-transfer", body);
		if (findBalance(response) != null) return readBalance(response);
		return balance(transfer.token(), transfer.partnerCode());
	}

	private JsonNode post(String path, ObjectNode body) {
		if (internalKey.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Operations key is not configured");
		}
		String json = mapper.writeValueAsString(body);
		ResponseStatusException last = null;
		for (int attempt = 0; attempt < 3; attempt++) {
			try {
				return readAccepted(send(path, json));
			} catch (Retryable ex) {
				last = ex.failure;
			}
		}
		throw last == null
				? new ResponseStatusException(HttpStatus.BAD_GATEWAY, "ERR-0020")
				: last;
	}

	private String send(String path, String json) {
		try {
			return http.post()
					.uri(path)
					.contentType(MediaType.APPLICATION_JSON)
					.header("X-Internal-Key", internalKey)
					.body(json)
					.retrieve()
					.body(String.class);
		} catch (ResourceAccessException ex) {
			throw new Retryable(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "ERR-0020"));
		} catch (RestClientResponseException ex) {
			throw failure(ex.getStatusCode().value(), ex.getResponseBodyAsString());
		}
	}

	private JsonNode readAccepted(String raw) {
		JsonNode body = readJson(raw);
		if (body == null) return mapper.nullNode();
		RuntimeException failure = failure(200, raw);
		if (failure instanceof Retryable retryable) throw retryable;
		if (failure != null) throw failure;
		return body;
	}

	private RuntimeException failure(int status, String raw) {
		JsonNode body = readJson(raw);
		String code = errorCode(body);
		String message = errorMessage(body);
		if (retryable(status, code)) {
			return new Retryable(new ResponseStatusException(HttpStatus.BAD_GATEWAY, code == null ? "ERR-0020" : code));
		}
		if (sessionClosed(code)) {
			return new ResponseStatusException(HttpStatus.CONFLICT, message == null ? code : message);
		}
		boolean refused = status == 400 || (body != null && body.has("status") && body.get("status").isBoolean() && !body.get("status").asBoolean());
		if (refused) {
			return new ResponseStatusException(HttpStatus.BAD_REQUEST, message == null ? "The bet was refused" : message);
		}
		if (status >= 400) {
			return new ResponseStatusException(HttpStatus.BAD_GATEWAY, message == null ? "Operations wallet was not available" : message);
		}
		return null;
	}

	private JsonNode readJson(String raw) {
		if (raw == null || raw.isBlank()) return null;
		try {
			return mapper.readTree(raw);
		} catch (RuntimeException ex) {
			return null;
		}
	}

	private static String errorCode(JsonNode body) {
		String code = text(body, "code");
		if (code == null) code = text(body, "errorCode");
		if (code == null) code = text(body, "error_code");
		if (code != null) return code;
		String message = text(body, "message");
		if (message == null) message = text(body, "error");
		if (message == null) return null;
		java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("ERR-\\d{4}|\\b(?:0011|0012|0013|0020|0021)\\b").matcher(message);
		if (!matcher.find()) return null;
		String found = matcher.group();
		return found.startsWith("ERR-") ? found : "ERR-" + found;
	}

	private static String errorMessage(JsonNode body) {
		String message = text(body, "message");
		if (message != null && !isNumber(message)) return message;
		return text(body, "error");
	}

	private static boolean isNumber(String value) {
		try {
			new BigDecimal(value);
			return true;
		} catch (NumberFormatException ex) {
			return false;
		}
	}

	private static boolean retryable(int status, String code) {
		if (status == 502 || status == 504) return true;
		return code != null && (code.contains("0020") || code.contains("0021"));
	}

	private static boolean sessionClosed(String code) {
		return code != null && (code.contains("0011") || code.contains("0012") || code.contains("0013"));
	}

	private static String text(JsonNode body, String field) {
		if (body == null || !body.has(field) || body.get(field).isNull()) return null;
		String value = body.get(field).asText().trim();
		return value.isEmpty() ? null : value;
	}

	private static final class Retryable extends RuntimeException {
		private final ResponseStatusException failure;

		private Retryable(ResponseStatusException failure) {
			this.failure = failure;
		}
	}

	private void putGid(ObjectNode body, String gid) {
		if (gid.matches("\\d+")) body.put("gid", Long.parseLong(gid));
		else body.put("gid", gid);
	}

	private BigDecimal readBalance(JsonNode body) {
		JsonNode node = findBalance(body);
		if (node == null) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Operations wallet did not return a balance");
		}
		return node.decimalValue();
	}

	private JsonNode findBalance(JsonNode body) {
		if (body == null || body.isNull()) return null;
		JsonNode direct = numberField(body, "balance");
		if (direct != null) return direct;
		direct = numberField(body, "message");
		if (direct != null) return direct;
		if (body.has("data")) {
			direct = numberField(body.get("data"), "balance");
			if (direct != null) return direct;
			direct = numberField(body.get("data"), "message");
			if (direct != null) return direct;
		}
		if (body.has("wallet")) return numberField(body.get("wallet"), "balance");
		return null;
	}

	private JsonNode numberField(JsonNode node, String field) {
		if (node == null || !node.has(field) || node.get(field).isNull()) return null;
		JsonNode value = node.get(field);
		if (value.isNumber()) return value;
		if (value.isTextual()) {
			try {
				return mapper.getNodeFactory().numberNode(new BigDecimal(value.asText().trim()));
			} catch (NumberFormatException ex) {
				return null;
			}
		}
		return null;
	}

}
