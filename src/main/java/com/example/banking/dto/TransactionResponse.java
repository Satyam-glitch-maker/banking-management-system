package com.example.banking.dto;

import com.example.banking.entity.BankTransaction;
import com.example.banking.entity.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        TransactionType type,
        BigDecimal amount,
        String sourceAccount,
        String destinationAccount,
        LocalDateTime createdAt
) {
    public static TransactionResponse from(BankTransaction transaction) {
        return new TransactionResponse(transaction.getId(), transaction.getType(),
                transaction.getAmount(), transaction.getSourceAccount(),
                transaction.getDestinationAccount(), transaction.getCreatedAt());
    }
}
