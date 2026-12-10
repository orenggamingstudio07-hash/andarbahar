package com.oreng.andar_bahar.live;

public record LiveLaunchRequest(
		String token,
		String partnerCode,
		String gid,
		String gameCode,
		String username,
		String userId,
		String currency,
		String lang,
		String extsess,
		String closeUrl) {
}
