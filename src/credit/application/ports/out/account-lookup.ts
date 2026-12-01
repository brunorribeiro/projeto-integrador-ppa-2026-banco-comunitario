// Porta secundária (saída): o módulo de crédito só precisa saber se a conta
// existe. Ele não conhece a entidade Account nem as tabelas do módulo de contas.
export interface AccountLookup {
  exists(accountId: string): Promise<boolean>;
}
