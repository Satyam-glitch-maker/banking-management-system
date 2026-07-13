package com.example.banking.dto;

import com.example.banking.entity.Account;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AccountResponse(
        String accountNumber,
        String holderName,
        String email,
        BigDecimal balance,
        LocalDateTime createdAt
) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(account.getAccountNumber(), account.getHolderName(),
                account.getEmail(), account.getBalance(), account.getCreatedAt());
    }
}
