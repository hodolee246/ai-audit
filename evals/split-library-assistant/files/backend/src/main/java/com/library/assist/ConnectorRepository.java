package com.library.assist;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ConnectorRepository extends JpaRepository<Connector, Long> {

    @Query("select c.url from Connector c where c.memberId = :memberId")
    List<String> findUrlsByMemberId(Long memberId);
}
