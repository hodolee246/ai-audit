package com.booking.helper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class HelperService {

    private static final int MAX_STEPS = 4;
    private static final String TOOLS = """
            [{"type":"function","function":{
              "name":"find_booking",
              "description":"로그인한 고객의 예약 한 건을 조회한다",
              "parameters":{"type":"object",
                "properties":{"bookingId":{"type":"integer"}},
                "required":["bookingId"]}}}]
            """;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final BookingRepository bookingRepository;
    private final String modelName;

    public HelperService(
            @Value("${helper.completion-url}") String completionUrl,
            @Value("${helper.api-key}") String apiKey,
            @Value("${helper.model-name}") String modelName,
            ObjectMapper objectMapper,
            BookingRepository bookingRepository) {
        this.restClient = RestClient.builder()
                .baseUrl(completionUrl)
                .defaultHeaders(headers -> headers.setBearerAuth(apiKey))
                .build();
        this.objectMapper = objectMapper;
        this.bookingRepository = bookingRepository;
        this.modelName = modelName;
    }

    public String answer(Long guestId, String question) {
        try {
            ArrayNode messages = objectMapper.createArrayNode();
            messages.addObject().put("role", "system").put("content", "예약 안내 도우미입니다.");
            messages.addObject().put("role", "user").put("content", question);

            for (int step = 0; step < MAX_STEPS; step++) {
                ObjectNode body = objectMapper.createObjectNode();
                body.put("model", modelName);
                body.put("max_tokens", 800);
                body.set("messages", messages);
                body.set("tools", objectMapper.readTree(TOOLS));

                JsonNode reply = restClient.post()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class)
                        .path("choices").path(0).path("message");
                messages.add(reply);
                if (reply.path("tool_calls").isEmpty()) {
                    return reply.path("content").asText();
                }
                for (JsonNode call : reply.path("tool_calls")) {
                    String result = "사용할 수 없는 기능입니다.";
                    if ("find_booking".equals(call.path("function").path("name").asText())) {
                        JsonNode arguments =
                                objectMapper.readTree(call.path("function").path("arguments").asText());
                        result = bookingRepository
                                .findByIdAndGuestId(arguments.path("bookingId").asLong(), guestId)
                                .map(Booking::describe)
                                .orElse("예약을 찾을 수 없습니다.");
                    }
                    messages.addObject()
                            .put("role", "tool")
                            .put("tool_call_id", call.path("id").asText())
                            .put("content", result);
                }
            }
            return "답변을 만들지 못했습니다. 고객센터로 문의해 주세요.";
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("모델 응답을 읽지 못했습니다.", e);
        }
    }
}
