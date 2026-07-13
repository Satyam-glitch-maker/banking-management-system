package com.example.banking.service;

import com.example.banking.dto.*;
import com.example.banking.entity.*;
import com.example.banking.exception.*;
import com.example.banking.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class BankingService {
    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;

    public BankingService(AccountRepository accountRepository,
                          BankTransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public AccountResponse createAccount(CreateAccountRequest request) {
        if (accountRepository.existsByEmail(request.email())) {
            throw new BadRequestException("An account with this email already exists");
        }

        Account account = new Account();
        account.setAccountNumber(generateAccountNumber());
        account.setHolderName(request.holderName().trim());
        account.setEmail(request.email().trim().toLowerCase());
        account.setBalance(BigDecimal.ZERO);

        return AccountResponse.from(accountRepository.save(account));
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccount(String accountNumber) {
        return AccountResponse.from(findAccount(accountNumber));
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAllAccounts() {
        return accountRepository.findAll().stream().map(AccountResponse::from).toList();
    }

    @Transactional
    public AccountResponse deposit(String accountNumber, BigDecimal amount) {
        validateAmount(amount);
        Account account = findAccountForUpdate(accountNumber);
        account.setBalance(account.getBalance().add(amount));
        accountRepository.save(account);
        transactionRepository.save(new BankTransaction(
                TransactionType.DEPOSIT, amount, null, accountNumber));
        return AccountResponse.from(account);
    }

    @Transactional
    public AccountResponse withdraw(String accountNumber, BigDecimal amount) {
        validateAmount(amount);
        Account account = findAccountForUpdate(accountNumber);
        ensureSufficientBalance(account, amount);
        account.setBalance(account.getBalance().subtract(amount));
        accountRepository.save(account);
        transactionRepository.save(new BankTransaction(
                TransactionType.WITHDRAWAL, amount, accountNumber, null));
        return AccountResponse.from(account);
    }

    @Transactional
    public void transfer(String sourceNumber, TransferRequest request) {
        validateAmount(request.amount());
        String destinationNumber = request.destinationAccount();

        if (sourceNumber.equals(destinationNumber)) {
            throw new BadRequestException("Source and destination accounts must be different");
        }

        // Lock in a consistent order to reduce deadlock risk.
        String first = sourceNumber.compareTo(destinationNumber) < 0 ? sourceNumber : destinationNumber;
        String second = sourceNumber.compareTo(destinationNumber) < 0 ? destinationNumber : sourceNumber;

        Account firstAccount = findAccountForUpdate(first);
        Account secondAccount = findAccountForUpdate(second);

        Account source = sourceNumber.equals(first) ? firstAccount : secondAccount;
        Account destination = destinationNumber.equals(first) ? firstAccount : secondAccount;

        ensureSufficientBalance(source, request.amount());
        source.setBalance(source.getBalance().subtract(request.amount()));
        destination.setBalance(destination.getBalance().add(request.amount()));

        accountRepository.save(source);
        accountRepository.save(destination);
        transactionRepository.save(new BankTransaction(
                TransactionType.TRANSFER, request.amount(), sourceNumber, destinationNumber));
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactions(String accountNumber) {
        findAccount(accountNumber);
        return transactionRepository
                .findBySourceAccountOrDestinationAccountOrderByCreatedAtDesc(accountNumber, accountNumber)
                .stream().map(TransactionResponse::from).toList();
    }

    private Account findAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Account not found: " + accountNumber));
    }

    private Account findAccountForUpdate(String accountNumber) {
        return accountRepository.findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Account not found: " + accountNumber));
    }

    private void validateAmount(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Amount must be greater than zero");
        }
        if (amount.scale() > 2) {
            throw new BadRequestException("Amount can have at most two decimal places");
        }
    }

    private void ensureSufficientBalance(Account account, BigDecimal amount) {
        if (account.getBalance().compareTo(amount) < 0) {
            throw new BadRequestException("Insufficient account balance");
        }
    }

    private String generateAccountNumber() {
        String number;
        do {
            number = "10" + UUID.randomUUID().toString().replace("-", "")
                    .substring(0, 10).toUpperCase();
        } while (accountRepository.findByAccountNumber(number).isPresent());
        return number;
    }
}
