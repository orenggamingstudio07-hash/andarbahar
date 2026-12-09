package com.oreng.andar_bahar.guest;

import org.springframework.stereotype.Service;

@Service
public class GuestSessionService {

	private final PlayerRepository players;

	private final WalletRepository wallets;

	private final GameSessionRepository sessions;

	public GuestSessionService(PlayerRepository players, WalletRepository wallets, GameSessionRepository sessions) {
		this.players = players;
		this.wallets = wallets;
		this.sessions = sessions;
	}

	public GuestSessionResponse start() {
		Player player = players.save(Player.guest());
		Wallet wallet = wallets.save(Wallet.openForGuest(player.getId()));
		GameSession session = sessions.save(GameSession.start(player.getId()));
		return GuestSessionResponse.from(session, player, wallet);
	}

}
