import { Account, type Transaction } from "./account.js";
import type { AccountRepository } from "./account-repository.js";

export interface AccountRow {
  id: string;
  holderName: string;
  document: string;
  balanceInCents: number;
}

export class InMemoryAccountRepository implements AccountRepository {
  private readonly rows = new Map<string, AccountRow>();
  private readonly transactions: Transaction[] = [];

  constructor(initialRows: AccountRow[] = []) {
    for (const row of initialRows) {
      this.rows.set(row.id, { ...row });
    }
  }

  async findAll(): Promise<Account[]> {
    return [...this.rows.values()].map(toAccount);
  }

  async findById(id: string): Promise<Account | null> {
    const row = this.rows.get(id);
    return row ? toAccount(row) : null;
  }

  async registerTransaction(account: Account, transaction: Transaction): Promise<void> {
    this.rows.set(account.id, {
      id: account.id,
      holderName: account.holderName,
      document: account.document,
      balanceInCents: account.balance,
    });
    this.transactions.push(transaction);
  }
}

function toAccount(row: AccountRow): Account {
  return new Account(row.id, row.holderName, row.document, row.balanceInCents);
}
