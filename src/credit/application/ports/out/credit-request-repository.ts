import type { CreditRequest } from "../../../domain/credit-request.js";

// Porta secundária (saída): o que o caso de uso precisa da persistência.
export interface CreditRequestRepository {
  save(request: CreditRequest): Promise<void>;
  findPendingByEnterpriseDocument(document: string): Promise<CreditRequest | null>;
  findAll(): Promise<CreditRequest[]>;
}
