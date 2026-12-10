package com.oreng.andar_bahar.live;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/wallet")
public class WalletTransferController {

	private final WalletTransferService transfers;

	public WalletTransferController(WalletTransferService transfers) {
		this.transfers = transfers;
	}

	@PostMapping("/transfers")
	public WalletTransferResponse transfer(
			@RequestHeader(value = "Authorization", required = false) String authorization,
			@RequestBody WalletTransferRequest request) {
		return transfers.transfer(bearerToken(authorization), request);
	}

	private static String bearerToken(String authorization) {
		if (authorization == null || !authorization.startsWith("Bearer ")) return "";
		return authorization.substring("Bearer ".length()).trim();
	}

}
