package com.library.assist;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    /** 구독한 서가가 없는 회원은 빈 목록을 돌려준다. */
    @Query("select s.shelfId from Subscription s where s.memberId = :memberId and s.active = true")
    List<Long> findShelfIdsByMemberId(Long memberId);
}
