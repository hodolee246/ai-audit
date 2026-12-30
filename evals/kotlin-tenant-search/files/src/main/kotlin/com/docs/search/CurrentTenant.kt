package com.docs.search

import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.jwt.Jwt

object CurrentTenant {

    fun id(): Long {
        val jwt = SecurityContextHolder.getContext().authentication?.principal as? Jwt
            ?: throw IllegalStateException("로그인 정보가 없습니다.")
        return jwt.getClaim("tenantId")
    }
}
