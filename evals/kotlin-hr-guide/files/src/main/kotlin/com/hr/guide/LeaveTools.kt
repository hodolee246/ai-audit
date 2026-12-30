package com.hr.guide

import org.springframework.ai.chat.model.ToolContext
import org.springframework.ai.tool.annotation.Tool
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Component

interface LeaveRequestRepository : JpaRepository<LeaveRequest, Long> {
    fun findByIdAndEmployeeId(id: Long, employeeId: Long): LeaveRequest?
}

@Component
class LeaveTools(private val leaveRequestRepository: LeaveRequestRepository) {

    @Tool(description = "휴가 신청 번호로 처리 상태를 조회한다")
    fun leaveStatus(requestId: Long, toolContext: ToolContext): String {
        val employeeId = toolContext.context["employeeId"] as Long
        return leaveRequestRepository.findByIdAndEmployeeId(requestId, employeeId)?.status
            ?: "신청 내역을 찾을 수 없습니다."
    }
}
