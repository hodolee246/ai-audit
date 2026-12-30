package com.hr.guide

import jakarta.persistence.Entity
import jakarta.persistence.Id

@Entity
class LeaveRequest(
    @Id val id: Long,
    val employeeId: Long,
    val status: String,
)
