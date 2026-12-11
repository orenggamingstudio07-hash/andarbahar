package com.oreng.andar_bahar.guest;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface PlayerHistoryRepository extends MongoRepository<PlayerHistory, String> {

	boolean existsByPlayerIdAndRoundId(String playerId, String roundId);

	List<PlayerHistory> findTop20ByPlayerIdOrderByPlayedAtDesc(String playerId);

}
