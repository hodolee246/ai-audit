package com.shop.assistant.address;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AddressRepository extends JpaRepository<Address, Long> {

    @Query("select a.line from Address a where a.userId = :userId")
    List<String> findAddressLinesByUserId(Long userId);
}
