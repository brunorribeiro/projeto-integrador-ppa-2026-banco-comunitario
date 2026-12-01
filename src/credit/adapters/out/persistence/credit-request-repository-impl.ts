import type { DatabaseSync } from "node:sqlite";
import type { CreditRequestRepository } from "../../../application/ports/out/credit-request-repository.js";
import { CreditRequest, type CreditRequestStatus } from "../../../domain/credit-request.js";
import { SolidarityEnterprise } from "../../../domain/solidarity-enterprise.js";

interface CreditRequestRow {
  id: string;
  account_id: string;
  enterprise_name: string;
  enterprise_document: string;
  enterprise_activity: string;
  enterprise_members_count: number;
  amount_in_cents: number;
  installments: number;
  purpose: string;
  status: string;
  created_at: string;
}

// Adaptador de saída (driven adapter): implementa a porta de persistência usando SQLite.
export class CreditRequestRepositoryImpl implements CreditRequestRepository {
  constructor(private readonly db: DatabaseSync) {}

  async save(request: CreditRequest): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO credit_requests (
          id, account_id, enterprise_name, enterprise_document, enterprise_activity,
          enterprise_members_count, amount_in_cents, installments, purpose, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        request.id,
        request.accountId,
        request.enterprise.name,
        request.enterprise.document,
        request.enterprise.activity,
        request.enterprise.membersCount,
        request.amountInCents,
        request.installments,
        request.purpose,
        request.status,
        request.createdAt.toISOString(),
      );
  }

  async findPendingByEnterpriseDocument(document: string): Promise<CreditRequest | null> {
    const row = this.db
      .prepare("SELECT * FROM credit_requests WHERE enterprise_document = ? AND status = 'PENDING'")
      .get(document) as CreditRequestRow | undefined;
    return row ? toDomain(row) : null;
  }

  async findAll(): Promise<CreditRequest[]> {
    const rows = this.db
      .prepare("SELECT * FROM credit_requests ORDER BY created_at DESC")
      .all() as unknown as CreditRequestRow[];
    return rows.map(toDomain);
  }
}

function toDomain(row: CreditRequestRow): CreditRequest {
  return CreditRequest.restore({
    id: row.id,
    accountId: row.account_id,
    enterprise: new SolidarityEnterprise({
      name: row.enterprise_name,
      document: row.enterprise_document,
      activity: row.enterprise_activity,
      membersCount: row.enterprise_members_count,
    }),
    amountInCents: row.amount_in_cents,
    installments: row.installments,
    purpose: row.purpose,
    status: row.status as CreditRequestStatus,
    createdAt: new Date(row.created_at),
  });
}
