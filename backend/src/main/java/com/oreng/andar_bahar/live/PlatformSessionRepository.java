package com.oreng.andar_bahar.live;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface PlatformSessionRepository extends MongoRepository<PlatformSession, String> {

	Optional<PlatformSession> findByToken(String token);

	List<PlatformSession> findByUserId(String userId);

}
