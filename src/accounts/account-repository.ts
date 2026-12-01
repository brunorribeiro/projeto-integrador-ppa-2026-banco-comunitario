import type { Account, Transaction } from "./account.js";

export interface AccountRepository {
  findAll(): Promise<Account[]>;
  findById(id: string): Promise<Account | null>;
  // Atualiza o saldo da conta e grava a movimentação que o alterou.
  registerTransaction(account: Account, transaction: Transaction): Promise<void>;
}
