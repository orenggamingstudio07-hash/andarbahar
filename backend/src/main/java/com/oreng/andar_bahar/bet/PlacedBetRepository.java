package com.oreng.andar_bahar.bet;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface PlacedBetRepository extends MongoRepository<PlacedBet, String> {

	Optional<PlacedBet> findByTranId(String tranId);

	List<PlacedBet> findBySessionId(String sessionId);

	List<PlacedBet> findBySessionIdAndRoundId(String sessionId, String roundId);

	List<PlacedBet> findByRoundId(String roundId);

	void deleteBySessionIdAndRoundId(String sessionId, String roundId);

}
