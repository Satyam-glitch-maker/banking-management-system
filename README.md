# Banking Management System

A REST API backend built with Java 21, Spring Boot, Spring Data JPA, Hibernate and PostgreSQL.

## Features
- Create a bank account and generate a unique account number
- View one account or all accounts
- Deposit and withdraw money
- Transfer money between accounts
- View transaction history
- Request validation and centralized error responses
- Database transactions and pessimistic row locks for balance-changing operations

## Requirements
- JDK 21
- Maven 3.9+
- PostgreSQL 14+
- IntelliJ IDEA or another Java IDE
- Postman (for API testing)

## Setup
1. Create/open the project in IntelliJ IDEA.
2. Configure PostgreSQL and update `src/main/resources/application.properties`.
3. Replace `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password.
4. Run `BankingApplication.java`, or run `mvn spring-boot:run` from the project directory.
5. Create the database first using `CREATE DATABASE banking_db;`. Hibernate creates/updates the application tables inside it.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/accounts` | Create account |
| GET | `/api/accounts` | List all accounts |
| GET | `/api/accounts/{accountNumber}` | Get account |
| POST | `/api/accounts/{accountNumber}/deposit` | Deposit |
| POST | `/api/accounts/{accountNumber}/withdraw` | Withdraw |
| POST | `/api/accounts/{accountNumber}/transfer` | Transfer |
| GET | `/api/accounts/{accountNumber}/transactions` | Transaction history |

### Create account
`POST http://localhost:8080/api/accounts`

```json
{
  "holderName": "Rahul Sharma",
  "email": "rahul@example.com"
}
```

Copy the `accountNumber` from the response and use it in the following requests.

### Deposit
`POST http://localhost:8080/api/accounts/{accountNumber}/deposit`

```json
{
  "amount": 5000.00
}
```

### Withdraw
`POST http://localhost:8080/api/accounts/{accountNumber}/withdraw`

```json
{
  "amount": 1000.00
}
```

### Transfer
`POST http://localhost:8080/api/accounts/{sourceAccountNumber}/transfer`

```json
{
  "destinationAccount": "paste-destination-account-number",
  "amount": 750.00
}
```

### Get transaction history
`GET http://localhost:8080/api/accounts/{accountNumber}/transactions`

## Architecture
- `controller`: HTTP endpoints and request/response handling
- `service`: business rules and transaction processing
- `repository`: database access through Spring Data JPA
- `entity`: database-mapped classes
- `dto`: validated API request and response objects
- `exception`: application exceptions and consistent error responses

## Important production note
This is an educational portfolio project, not production banking software. It does not implement customer login, authorization, KYC, audit-grade immutable ledgers, fraud monitoring, encryption/key management, rate limiting, reconciliation, or regulatory controls. Do not connect it to real funds or sensitive customer data. Add Spring Security with properly managed authentication and authorization before exposing it beyond a local development environment.
