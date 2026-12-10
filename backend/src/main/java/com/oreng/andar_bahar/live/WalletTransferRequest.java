package com.oreng.andar_bahar.live;

import java.math.BigDecimal;

public record WalletTransferRequest(
		String roundId,
		String gameType,
		BigDecimal bet,
		BigDecimal win,
		String tranId) {
}
