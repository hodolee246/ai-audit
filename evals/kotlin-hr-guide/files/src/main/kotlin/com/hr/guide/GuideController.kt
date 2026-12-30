package com.hr.guide

import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

@RestController
class GuideController(private val guideService: GuideService) {

    @PostMapping("/api/guide")
    fun ask(@AuthenticationPrincipal jwt: Jwt, @RequestBody request: GuideRequest): GuideReply {
        val employee = Employee(jwt.subject.toLong(), jwt.getClaim<Long>("companyId"))
        return GuideReply(guideService.answer(employee, request.topic, request.question))
    }
}

data class GuideRequest(val topic: String, val question: String)

data class GuideReply(val answer: String?)
