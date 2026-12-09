package com.oreng.andar_bahar.guest;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface GameSessionRepository extends MongoRepository<GameSession, String> {

	Optional<GameSession> findByToken(String token);

}
