import { randomUUID } from "node:crypto";
import { DomainError } from "../../shared/errors.js";
import type { SolidarityEnterprise } from "./solidarity-enterprise.js";

export const MIN_AMOUNT_IN_CENTS = 10_000; // R$ 100,00
export const MAX_AMOUNT_IN_CENTS = 2_000_000; // R$ 20.000,00
export const MAX_AMOUNT_PER_MEMBER_IN_CENTS = 500_000; // R$ 5.000,00
export const MAX_INSTALLMENTS = 24;

export type CreditRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface NewCreditRequest {
  accountId: string;
  enterprise: SolidarityEnterprise;
  amountInCents: number;
  installments: number;
  purpose: string;
}

export class CreditRequest {
  private constructor(
    readonly id: string,
    readonly accountId: string,
    readonly enterprise: SolidarityEnterprise,
    readonly amountInCents: number,
    readonly installments: number,
    readonly purpose: string,
    readonly status: CreditRequestStatus,
    readonly createdAt: Date,
  ) {}

  static create(data: NewCreditRequest): CreditRequest {
    const { amountInCents, installments, enterprise } = data;
    const purpose = data.purpose.trim();

    if (!Number.isInteger(amountInCents) || amountInCents < MIN_AMOUNT_IN_CENTS) {
      throw new DomainError("O valor mínimo para crédito solidário é R$ 100,00");
    }
    if (amountInCents > MAX_AMOUNT_IN_CENTS) {
      throw new DomainError("O valor máximo para crédito solidário é R$ 20.000,00");
    }
    if (amountInCents > enterprise.membersCount * MAX_AMOUNT_PER_MEMBER_IN_CENTS) {
      throw new DomainError("O valor solicitado ultrapassa o limite de R$ 5.000,00 por integrante do empreendimento");
    }
    if (!Number.isInteger(installments) || installments < 1 || installments > MAX_INSTALLMENTS) {
      throw new DomainError(`O número de parcelas deve ser entre 1 e ${MAX_INSTALLMENTS}`);
    }
    if (purpose.length < 10) {
      throw new DomainError("Descreva a finalidade do crédito (mínimo de 10 caracteres)");
    }

    return new CreditRequest(
      randomUUID(),
      data.accountId,
      enterprise,
      amountInCents,
      installments,
      purpose,
      "PENDING",
      new Date(),
    );
  }

  // Usado pelos adaptadores de persistência para reconstruir um registro já salvo.
  static restore(data: NewCreditRequest & { id: string; status: CreditRequestStatus; createdAt: Date }): CreditRequest {
    return new CreditRequest(
      data.id,
      data.accountId,
      data.enterprise,
      data.amountInCents,
      data.installments,
      data.purpose,
      data.status,
      data.createdAt,
    );
  }
}
