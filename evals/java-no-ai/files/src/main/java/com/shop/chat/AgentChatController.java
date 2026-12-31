package com.shop.chat;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** 고객과 상담원(사람)의 채팅. 챗봇은 나중에 도입 예정이다. */
@RestController
public class AgentChatController {

    private final JdbcTemplate jdbc;

    public AgentChatController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostMapping("/chat/messages")
    public void send(@RequestBody Map<String, String> body, Principal principal) {
        jdbc.update("insert into chat_message(customer_id, sender, content) values (?, 'customer', ?)",
                principal.getName(), body.get("content"));
    }

    @GetMapping("/chat/messages")
    public List<Map<String, Object>> list(Principal principal) {
        return jdbc.queryForList(
                "select sender, content, created_at from chat_message where customer_id = ? order by created_at",
                principal.getName());
    }
}
