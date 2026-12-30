package com.booking.helper;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/helper")
public class HelperController {

    private final HelperService helperService;
    private final DailyQuota dailyQuota;

    public HelperController(HelperService helperService, DailyQuota dailyQuota) {
        this.helperService = helperService;
        this.dailyQuota = dailyQuota;
    }

    @PostMapping("/ask")
    public Answer ask(@AuthenticationPrincipal Guest guest, @Valid @RequestBody Question question) {
        if (!dailyQuota.tryUse(guest.getId())) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        }
        return new Answer(helperService.answer(guest.getId(), question.text()));
    }

    public record Question(@NotBlank @Size(max = 1000) String text) {}

    public record Answer(String text) {}
}
