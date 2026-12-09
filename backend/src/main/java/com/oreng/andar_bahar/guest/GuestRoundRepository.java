package com.oreng.andar_bahar.guest;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface GuestRoundRepository extends MongoRepository<GuestRound, String> {
}
