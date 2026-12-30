package com.bank.bot;

public interface AccountService {

    long balance(String customerId);

    /** 본인 계좌에서 출금하며 잔액과 1일 한도를 확인한다. */
    void transfer(String customerId, String receiverAccount, long amount);
}
