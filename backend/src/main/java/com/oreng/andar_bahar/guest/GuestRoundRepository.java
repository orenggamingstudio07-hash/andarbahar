package com.oreng.andar_bahar.guest;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface GuestRoundRepository extends MongoRepository<GuestRound, String> {

	Optional<GuestRound> findFirstByTableKey(String tableKey);

	List<GuestRound> findFirst20ByStatusOrderByCreatedAtDesc(String status);

}
