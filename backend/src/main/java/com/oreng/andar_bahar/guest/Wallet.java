package com.oreng.andar_bahar.guest;

import java.math.BigDecimal;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "wallets")
public class Wallet {

	public static final BigDecimal GUEST_OPENING_BALANCE = new BigDecimal("10000.00");

	public static final String CURRENCY = "INR";

	@Id
	private String id;

	private String playerId;

	private BigDecimal balance;

	private String currency;

	public static Wallet openForGuest(String playerId) {
		Wallet wallet = new Wallet();
		wallet.playerId = playerId;
		wallet.balance = GUEST_OPENING_BALANCE;
		wallet.currency = CURRENCY;
		return wallet;
	}

	public String getId() {
		return id;
	}

	public void setId(String id) {
		this.id = id;
	}

	public String getPlayerId() {
		return playerId;
	}

	public BigDecimal getBalance() {
		return balance;
	}

	public String getCurrency() {
		return currency;
	}

}
