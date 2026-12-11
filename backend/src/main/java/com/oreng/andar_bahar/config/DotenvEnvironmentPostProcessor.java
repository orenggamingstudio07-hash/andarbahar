package com.oreng.andar_bahar.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

public class DotenvEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

	@Override
	public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
		Path envFile = Path.of(".env");
		if (!Files.isRegularFile(envFile)) return;

		Map<String, Object> values = new HashMap<>();
		try {
			for (String line : Files.readAllLines(envFile)) {
				String trimmed = line.trim();
				if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
				if (trimmed.startsWith("export ")) trimmed = trimmed.substring("export ".length()).trim();
				int split = trimmed.indexOf('=');
				if (split < 1) continue;
				String key = trimmed.substring(0, split).trim();
				String value = stripQuotes(trimmed.substring(split + 1).trim());
				values.put(key, value);
			}
		} catch (IOException ex) {
			throw new IllegalStateException("Could not read .env", ex);
		}

		if (values.containsKey("MONGODB_URI")) {
			values.put("spring.mongodb.uri", values.get("MONGODB_URI"));
		}
		if (values.containsKey("CORS_ALLOWED_ORIGINS")) {
			values.put("app.cors.allowed-origins", values.get("CORS_ALLOWED_ORIGINS"));
		}
		if (values.containsKey("JWT_SECRET")) {
			values.put("jwt.secret", values.get("JWT_SECRET"));
		}
		if (values.containsKey("PORT")) {
			values.put("server.port", values.get("PORT"));
		}
		if (values.containsKey("APP_MODE")) {
			values.put("app.mode", values.get("APP_MODE"));
		}
		if (values.containsKey("OPERATIONS_BASE_URL")) {
			values.put("operations.base-url", values.get("OPERATIONS_BASE_URL"));
		}
		if (values.containsKey("OPERATIONS_INTERNAL_KEY")) {
			values.put("operations.internal-key", values.get("OPERATIONS_INTERNAL_KEY"));
		}
		if (values.containsKey("SOCKET_PORT")) {
			values.put("socket.port", values.get("SOCKET_PORT"));
		}
		if (values.containsKey("ROUND_BET_LIMIT")) {
			values.put("bet.round-limit", values.get("ROUND_BET_LIMIT"));
		}
		if (values.containsKey("ROUND_PROFIT_PERCENT")) {
			values.put("bet.round-profit-percent", values.get("ROUND_PROFIT_PERCENT"));
		}
		if (!values.isEmpty()) {
			environment.getPropertySources().addFirst(new MapPropertySource("dotenv", values));
		}
	}

	@Override
	public int getOrder() {
		return Ordered.LOWEST_PRECEDENCE;
	}

	private static String stripQuotes(String value) {
		if (value.length() >= 2) {
			char first = value.charAt(0);
			char last = value.charAt(value.length() - 1);
			if ((first == '"' && last == '"') || (first == '\'' && last == '\'')) {
				return value.substring(1, value.length() - 1);
			}
		}
		return value;
	}

}
