import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Account } from "../src/accounts/account.js";
import { AccountService } from "../src/accounts/account-service.js";
import { InMemoryAccountRepository } from "../src/accounts/in-memory-account-repository.js";
import { DomainError, NotFoundError } from "../src/shared/errors.js";

describe("Account", () => {
  it("soma o depósito ao saldo", () => {
    const account = new Account("1", "Maria", "123", 1000);

    const transaction = account.deposit(500);

    assert.equal(account.balance, 1500);
    assert.equal(transaction.type, "DEPOSIT");
    assert.equal(transaction.amountInCents, 500);
  });

  it("rejeita depósito com valor zero ou negativo", () => {
    const account = new Account("1", "Maria", "123", 1000);

    assert.throws(() => account.deposit(0), DomainError);
    assert.throws(() => account.deposit(-100), DomainError);
    assert.equal(account.balance, 1000);
  });

  it("rejeita depósito acima do limite", () => {
    const account = new Account("1", "Maria", "123", 0);

    assert.throws(() => account.deposit(1_000_001), DomainError);
  });
});

describe("AccountService", () => {
  it("deposita e persiste o novo saldo", async () => {
    const repository = new InMemoryAccountRepository([
      { id: "1", holderName: "Maria", document: "123", balanceInCents: 1000 },
    ]);
    const service = new AccountService(repository);

    await service.deposit("1", 250);

    const saved = await repository.findById("1");
    assert.equal(saved?.balance, 1250);
  });

  it("falha quando a conta não existe", async () => {
    const service = new AccountService(new InMemoryAccountRepository());

    await assert.rejects(() => service.deposit("99", 100), NotFoundError);
  });
});
