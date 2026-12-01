import { NotFoundError } from "../shared/errors.js";
import type { Account, Transaction } from "./account.js";
import type { AccountRepository } from "./account-repository.js";

export class AccountService {
  constructor(private readonly accounts: AccountRepository) {}

  list(): Promise<Account[]> {
    return this.accounts.findAll();
  }

  async getById(id: string): Promise<Account> {
    const account = await this.accounts.findById(id);
    if (!account) {
      throw new NotFoundError("Conta não encontrada");
    }
    return account;
  }

  async deposit(accountId: string, amountInCents: number): Promise<{ account: Account; transaction: Transaction }> {
    const account = await this.getById(accountId);
    const transaction = account.deposit(amountInCents);
    await this.accounts.registerTransaction(account, transaction);
    return { account, transaction };
  }
}
