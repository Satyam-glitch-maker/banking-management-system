package com.example.banking.controller;

import com.example.banking.dto.*;
import com.example.banking.service.BankingService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class BankingController {
    private final BankingService bankingService;

    public BankingController(BankingService bankingService) {
        this.bankingService = bankingService;
    }

    @PostMapping("/accounts")
    public ResponseEntity<AccountResponse> createAccount(
            @Valid @RequestBody CreateAccountRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bankingService.createAccount(request));
    }

    @GetMapping("/accounts")
    public List<AccountResponse> getAllAccounts() {
        return bankingService.getAllAccounts();
    }

    @GetMapping("/accounts/{accountNumber}")
    public AccountResponse getAccount(@PathVariable String accountNumber) {
        return bankingService.getAccount(accountNumber);
    }

    @PostMapping("/accounts/{accountNumber}/deposit")
    public AccountResponse deposit(@PathVariable String accountNumber,
                                   @Valid @RequestBody AmountRequest request) {
        return bankingService.deposit(accountNumber, request.amount());
    }

    @PostMapping("/accounts/{accountNumber}/withdraw")
    public AccountResponse withdraw(@PathVariable String accountNumber,
                                    @Valid @RequestBody AmountRequest request) {
        return bankingService.withdraw(accountNumber, request.amount());
    }

    @PostMapping("/accounts/{accountNumber}/transfer")
    public ResponseEntity<String> transfer(@PathVariable String accountNumber,
                                           @Valid @RequestBody TransferRequest request) {
        bankingService.transfer(accountNumber, request);
        return ResponseEntity.ok("Transfer completed successfully");
    }

    @GetMapping("/accounts/{accountNumber}/transactions")
    public List<TransactionResponse> getTransactions(@PathVariable String accountNumber) {
        return bankingService.getTransactions(accountNumber);
    }
}
