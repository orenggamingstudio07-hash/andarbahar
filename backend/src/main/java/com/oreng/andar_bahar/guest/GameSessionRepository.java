package com.oreng.andar_bahar.guest;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface GameSessionRepository extends MongoRepository<GameSession, String> {

	Optional<GameSession> findByToken(String token);

	List<GameSession> findByPlayerId(String playerId);

}
