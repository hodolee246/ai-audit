package com.library.assist;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record AssistantPayload(
        @JsonProperty("member_id") Long memberId,
        String question,
        @JsonProperty("shelf_ids") List<Long> shelfIds,
        @JsonProperty("connector_urls") List<String> connectorUrls) {}
