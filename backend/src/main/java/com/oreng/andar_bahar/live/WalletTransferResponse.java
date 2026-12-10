package com.oreng.andar_bahar.live;

import java.math.BigDecimal;

public record WalletTransferResponse(BigDecimal balance, String currency) {
}
