import type { AccountRepository } from "../../../../accounts/account-repository.js";
import type { AccountLookup } from "../../../application/ports/out/account-lookup.js";

// Adaptador de saída que conecta o módulo de crédito ao módulo de contas.
export class AccountLookupAdapter implements AccountLookup {
  constructor(private readonly accounts: AccountRepository) {}

  async exists(accountId: string): Promise<boolean> {
    return (await this.accounts.findById(accountId)) !== null;
  }
}
