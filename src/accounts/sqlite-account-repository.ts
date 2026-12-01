import type { DatabaseSync } from "node:sqlite";
import { Account, type Transaction } from "./account.js";
import type { AccountRepository } from "./account-repository.js";

interface AccountRow {
  id: string;
  holder_name: string;
  document: string;
  balance_in_cents: number;
}

export class SqliteAccountRepository implements AccountRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findAll(): Promise<Account[]> {
    const rows = this.db.prepare("SELECT * FROM accounts ORDER BY id").all() as unknown as AccountRow[];
    return rows.map(toAccount);
  }

  async findById(id: string): Promise<Account | null> {
    const row = this.db.prepare("SELECT * FROM accounts WHERE id = ?").get(id) as AccountRow | undefined;
    return row ? toAccount(row) : null;
  }

  async registerTransaction(account: Account, transaction: Transaction): Promise<void> {
    // Saldo e movimentação são gravados juntos: ou os dois, ou nenhum.
    this.db.exec("BEGIN");
    try {
      this.db
        .prepare("UPDATE accounts SET balance_in_cents = ? WHERE id = ?")
        .run(account.balance, account.id);
      this.db
        .prepare("INSERT INTO transactions (id, account_id, type, amount_in_cents, created_at) VALUES (?, ?, ?, ?, ?)")
        .run(
          transaction.id,
          transaction.accountId,
          transaction.type,
          transaction.amountInCents,
          transaction.createdAt.toISOString(),
        );
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
}

function toAccount(row: AccountRow): Account {
  return new Account(row.id, row.holder_name, row.document, row.balance_in_cents);
}
