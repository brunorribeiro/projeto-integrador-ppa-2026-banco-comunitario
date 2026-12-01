// Porta primária (entrada): contrato que os adaptadores de entrada usam para
// solicitar crédito solidário. Não depende de HTTP nem de Express.

export interface CreateSolidarityCreditCommand {
  accountId: string;
  enterprise: {
    name: string;
    document: string;
    activity: string;
    membersCount: number;
  };
  amountInCents: number;
  installments: number;
  purpose: string;
}

export interface SolidarityCreditOutput {
  id: string;
  accountId: string;
  enterprise: {
    name: string;
    document: string;
    activity: string;
    membersCount: number;
  };
  amountInCents: number;
  installments: number;
  purpose: string;
  status: string;
  createdAt: Date;
}

export interface CreateSolidarityCreditApplication {
  execute(command: CreateSolidarityCreditCommand): Promise<SolidarityCreditOutput>;
}
