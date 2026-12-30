package com.booking.helper;

import java.time.Duration;
import java.time.LocalDate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

@Component
public class DailyQuota {

    private static final long LIMIT = 30;

    private final StringRedisTemplate redisTemplate;

    public DailyQuota(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public boolean tryUse(Long guestId) {
        String key = "helper:%s:%s".formatted(LocalDate.now(), guestId);
        Long used = redisTemplate.opsForValue().increment(key);
        redisTemplate.expire(key, Duration.ofDays(2));
        return used != null && used <= LIMIT;
    }
}
