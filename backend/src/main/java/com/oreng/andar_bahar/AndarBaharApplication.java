package com.oreng.andar_bahar;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AndarBaharApplication {

	public static void main(String[] args) {
		loadDotEnv(Path.of(".env"));
		SpringApplication.run(AndarBaharApplication.class, args);
	}

	static void loadDotEnv(Path envFile) {
		if (!Files.isRegularFile(envFile)) return;
		try {
			for (String line : Files.readAllLines(envFile)) {
				String trimmed = line.trim();
				if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
				if (trimmed.startsWith("export ")) trimmed = trimmed.substring("export ".length()).trim();
				int split = trimmed.indexOf('=');
				if (split < 1) continue;
				String key = trimmed.substring(0, split).trim();
				String value = stripQuotes(trimmed.substring(split + 1).trim());
				System.setProperty(key, value);
				if ("MONGODB_URI".equals(key)) System.setProperty("spring.mongodb.uri", value);
				if ("CORS_ALLOWED_ORIGINS".equals(key)) System.setProperty("app.cors.allowed-origins", value);
				if ("JWT_SECRET".equals(key)) System.setProperty("jwt.secret", value);
				if ("PORT".equals(key)) System.setProperty("server.port", value);
				if ("APP_MODE".equals(key)) System.setProperty("app.mode", value);
				if ("OPERATIONS_BASE_URL".equals(key)) System.setProperty("operations.base-url", value);
				if ("OPERATIONS_INTERNAL_KEY".equals(key)) System.setProperty("operations.internal-key", value);
				if ("SOCKET_PORT".equals(key)) System.setProperty("socket.port", value);
				if ("ROUND_BET_LIMIT".equals(key)) System.setProperty("bet.round-limit", value);
			}
		} catch (IOException ex) {
			throw new IllegalStateException("Could not read .env", ex);
		}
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
