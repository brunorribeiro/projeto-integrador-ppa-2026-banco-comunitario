import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedAccounts } from "../accounts/seed.js";

const schema = `
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    holder_name TEXT NOT NULL,
    document TEXT NOT NULL UNIQUE,
    balance_in_cents INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id),
    type TEXT NOT NULL,
    amount_in_cents INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS credit_requests (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    enterprise_name TEXT NOT NULL,
    enterprise_document TEXT NOT NULL,
    enterprise_activity TEXT NOT NULL,
    enterprise_members_count INTEGER NOT NULL,
    amount_in_cents INTEGER NOT NULL,
    installments INTEGER NOT NULL,
    purpose TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`;

// Abre (ou cria) o banco SQLite, cria as tabelas e insere as contas de exemplo
// na primeira execução. Use ":memory:" para um banco temporário (testes).
export function openDatabase(path: string): DatabaseSync {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(schema);

  const { total } = db.prepare("SELECT COUNT(*) AS total FROM accounts").get() as { total: number };
  if (total === 0) {
    const insert = db.prepare(
      "INSERT INTO accounts (id, holder_name, document, balance_in_cents) VALUES (?, ?, ?, ?)",
    );
    for (const account of seedAccounts) {
      insert.run(account.id, account.holderName, account.document, account.balanceInCents);
    }
  }

  return db;
}
