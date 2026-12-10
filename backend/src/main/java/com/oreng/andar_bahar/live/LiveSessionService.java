package com.oreng.andar_bahar.live;

import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LiveSessionService {

	private final PlatformSessionRepository sessions;

	private final OperationsWallet wallet;

	public LiveSessionService(PlatformSessionRepository sessions, OperationsWallet wallet) {
		this.sessions = sessions;
		this.wallet = wallet;
	}

	public LiveSessionResponse start(LiveLaunchRequest request) {
		if (request == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Launch parameters are missing");
		}
		String token = required(request.token(), "token");
		PlatformSession existing = sessions.findByToken(token).orElse(null);
		if (existing != null) {
			return opened(existing);
		}

		PlatformSession session = new PlatformSession();
		session.setToken(token);
		session.setPartnerCode(partnerCode(request.partnerCode()));
		session.setGid(required(request.gid(), "gid"));
		session.setGameCode(required(request.gameCode(), "game_code"));
		session.setUsername(required(request.username(), "username"));
		session.setUserId(blankToNull(request.userId()));
		session.setCurrency(currency(request.currency()));
		session.setLang(language(request.lang()));
		session.setExtsess(blankToNull(request.extsess()));
		session.setCloseUrl(closeUrl(request.closeUrl()));
		session.setCreatedAt(Instant.now());
		return opened(sessions.save(session));
	}

	private LiveSessionResponse opened(PlatformSession session) {
		BigDecimal balance = wallet.balance(session.getToken(), session.getPartnerCode());
		return LiveSessionResponse.from(session, balance);
	}

	private static String partnerCode(String value) {
		String code = required(value, "partner_code").toUpperCase();
		if (!code.equals(value.trim())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "partner_code must be uppercase");
		}
		return code;
	}

	private static String currency(String value) {
		if (value == null || value.isBlank()) return "INR";
		String code = value.trim().toUpperCase();
		if (!code.matches("[A-Z]{3}")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "currency must be a 3-letter ISO code");
		}
		return code;
	}

	private static String language(String value) {
		if (value == null || value.isBlank()) return "en";
		String lang = value.trim().toLowerCase();
		if (!lang.matches("[a-z]{2}(-[a-z]{2})?")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "lang must be a lowercase language code");
		}
		return lang;
	}

	private static String closeUrl(String value) {
		if (value == null || value.isBlank()) return null;
		try {
			URI uri = URI.create(value.trim());
			String scheme = uri.getScheme();
			if (scheme == null || (!scheme.equals("https") && !scheme.equals("http")) || uri.getHost() == null) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "close_url must be an http(s) lobby URL");
			}
			return uri.toString();
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "close_url must be an http(s) lobby URL");
		}
	}

	private static String required(String value, String name) {
		if (value == null || value.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, name + " is required");
		}
		return value.trim();
	}

	private static String blankToNull(String value) {
		if (value == null || value.isBlank()) return null;
		return value.trim();
	}

}
