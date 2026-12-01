import { DomainError, NotFoundError } from "../../shared/errors.js";
import { CreditRequest } from "../domain/credit-request.js";
import { SolidarityEnterprise } from "../domain/solidarity-enterprise.js";
import type {
  CreateSolidarityCreditApplication,
  CreateSolidarityCreditCommand,
  SolidarityCreditOutput,
} from "./ports/in/create-solidarity-credit-application.js";
import type { AccountLookup } from "./ports/out/account-lookup.js";
import type { CreditRequestRepository } from "./ports/out/credit-request-repository.js";

export class CreateSolidarityCreditUseCase implements CreateSolidarityCreditApplication {
  constructor(
    private readonly creditRequests: CreditRequestRepository,
    private readonly accounts: AccountLookup,
  ) {}

  async execute(command: CreateSolidarityCreditCommand): Promise<SolidarityCreditOutput> {
    if (!(await this.accounts.exists(command.accountId))) {
      throw new NotFoundError("Conta não encontrada");
    }

    const enterprise = new SolidarityEnterprise(command.enterprise);

    const pending = await this.creditRequests.findPendingByEnterpriseDocument(enterprise.document);
    if (pending) {
      throw new DomainError("Este empreendimento já possui uma solicitação de crédito em análise");
    }

    const request = CreditRequest.create({
      accountId: command.accountId,
      enterprise,
      amountInCents: command.amountInCents,
      installments: command.installments,
      purpose: command.purpose,
    });

    await this.creditRequests.save(request);

    return toOutput(request);
  }
}

export function toOutput(request: CreditRequest): SolidarityCreditOutput {
  return {
    id: request.id,
    accountId: request.accountId,
    enterprise: {
      name: request.enterprise.name,
      document: request.enterprise.document,
      activity: request.enterprise.activity,
      membersCount: request.enterprise.membersCount,
    },
    amountInCents: request.amountInCents,
    installments: request.installments,
    purpose: request.purpose,
    status: request.status,
    createdAt: request.createdAt,
  };
}
