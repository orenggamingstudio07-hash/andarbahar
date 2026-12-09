package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;

public record GuestSessionResponse(
		String sessionId,
		String token,
		String status,
		PlayerProfile player,
		WalletBalance wallet) {

	public record PlayerProfile(String id, String name, boolean guest) {
	}

	public record WalletBalance(BigDecimal balance, String currency) {
	}

	public static GuestSessionResponse from(GameSession session, Player player, Wallet wallet) {
		return new GuestSessionResponse(
				session.getId(),
				session.getToken(),
				session.getStatus(),
				new PlayerProfile(player.getId(), player.getDisplayName(), player.isGuest()),
				new WalletBalance(wallet.getBalance(), wallet.getCurrency()));
	}

}
