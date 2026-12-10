package com.oreng.andar_bahar.live;

import java.math.BigDecimal;

public record LiveSessionResponse(
		String sessionId,
		String status,
		PlayerProfile player,
		WalletBalance wallet,
		String lang,
		String closeUrl,
		String partnerCode,
		String gid,
		String gameCode) {

	public record PlayerProfile(String id, String name, boolean guest) {
	}

	public record WalletBalance(BigDecimal balance, String currency) {
	}

	public static LiveSessionResponse from(PlatformSession session, BigDecimal balance) {
		return new LiveSessionResponse(
				session.getId(),
				PlatformSession.STATUS_LIVE,
				new PlayerProfile(session.getUserId() != null ? session.getUserId() : session.getId(), session.getUsername(), false),
				new WalletBalance(balance, session.getCurrency()),
				session.getLang(),
				session.getCloseUrl(),
				session.getPartnerCode(),
				session.getGid(),
				session.getGameCode());
	}

}
