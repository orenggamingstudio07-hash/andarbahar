package com.oreng.andar_bahar.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WalletTransferServiceTest {

	@Mock
	private PlatformSessionRepository sessions;

	@Mock
	private OperationsWallet wallet;

	private WalletTransferService transfers;

	@BeforeEach
	void setUp() {
		transfers = new WalletTransferService(sessions, wallet);
		PlatformSession session = new PlatformSession();
		session.setToken("launch-token");
		session.setPartnerCode("ALPHA-TEST");
		session.setGid("1001");
		session.setCurrency("INR");
		when(sessions.findByToken("launch-token")).thenReturn(Optional.of(session));
	}

	@Test
	void betDebitsWithTypeOne() {
		when(wallet.transfer(any())).thenReturn(new BigDecimal("990.00"));

		WalletTransferResponse response = transfers.transfer("launch-token", new WalletTransferRequest(
				"rnd8841", "bet", new BigDecimal("10"), BigDecimal.ZERO, "1001-rnd8841-1"));

		ArgumentCaptor<OperationsWallet.CreditTransfer> captor = ArgumentCaptor.forClass(OperationsWallet.CreditTransfer.class);
		verify(wallet).transfer(captor.capture());
		OperationsWallet.CreditTransfer sent = captor.getValue();
		assertThat(sent.partnerCode()).isEqualTo("ALPHA-TEST");
		assertThat(sent.gid()).isEqualTo("1001");
		assertThat(sent.bet()).isEqualByComparingTo("10.00");
		assertThat(sent.win()).isEqualByComparingTo("0.00");
		assertThat(sent.gameType()).isEqualTo("bet");
		assertThat(sent.ttype()).isEqualTo(1);
		assertThat(sent.tranId()).isEqualTo("1001-rnd8841-1");
		assertThat(sent.roundId()).isEqualTo("rnd8841");
		assertThat(response.balance()).isEqualByComparingTo("990.00");
	}

	@Test
	void refundUsesTypeTwo() {
		when(wallet.transfer(any())).thenReturn(new BigDecimal("1000.00"));

		transfers.transfer("launch-token", new WalletTransferRequest(
				"rnd8841", "refund", new BigDecimal("10"), BigDecimal.ZERO, "1001-rnd8841-refund"));

		ArgumentCaptor<OperationsWallet.CreditTransfer> captor = ArgumentCaptor.forClass(OperationsWallet.CreditTransfer.class);
		verify(wallet).transfer(captor.capture());
		assertThat(captor.getValue().ttype()).isEqualTo(2);
		assertThat(captor.getValue().gameType()).isEqualTo("refund");
	}

}
