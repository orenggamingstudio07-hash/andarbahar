package com.oreng.andar_bahar.live;

import java.math.BigDecimal;

public interface OperationsWallet {

	BigDecimal balance(String token, String partnerCode);

	BigDecimal transfer(CreditTransfer transfer);

	record CreditTransfer(
			String token,
			String partnerCode,
			String gid,
			BigDecimal bet,
			BigDecimal win,
			String gameType,
			String tranId,
			int ttype,
			String roundId) {
	}

}
