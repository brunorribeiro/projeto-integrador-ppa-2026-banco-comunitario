import { randomUUID } from "node:crypto";
import { DomainError } from "../shared/errors.js";

export const MAX_DEPOSIT_IN_CENTS = 1_000_000; // R$ 10.000,00

export type TransactionType = "DEPOSIT";

export interface Transaction {
  id: string;
  accountId: string;
  type: TransactionType;
  amountInCents: number;
  createdAt: Date;
}

export class Account {
  constructor(
    readonly id: string,
    readonly holderName: string,
    readonly document: string,
    private balanceInCents: number,
  ) {}

  get balance(): number {
    return this.balanceInCents;
  }

  deposit(amountInCents: number): Transaction {
    if (!Number.isInteger(amountInCents) || amountInCents <= 0) {
      throw new DomainError("O valor do depósito deve ser maior que zero");
    }
    if (amountInCents > MAX_DEPOSIT_IN_CENTS) {
      throw new DomainError("Depósitos acima de R$ 10.000,00 devem ser feitos presencialmente na sede do banco");
    }

    this.balanceInCents += amountInCents;

    return {
      id: randomUUID(),
      accountId: this.id,
      type: "DEPOSIT",
      amountInCents,
      createdAt: new Date(),
    };
  }
}
