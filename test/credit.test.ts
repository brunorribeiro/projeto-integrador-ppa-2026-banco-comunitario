import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { CreateSolidarityCreditUseCase } from "../src/credit/application/create-solidarity-credit-use-case.js";
import type { CreateSolidarityCreditCommand } from "../src/credit/application/ports/in/create-solidarity-credit-application.js";
import type { AccountLookup } from "../src/credit/application/ports/out/account-lookup.js";
import type { CreditRequestRepository } from "../src/credit/application/ports/out/credit-request-repository.js";
import type { CreditRequest } from "../src/credit/domain/credit-request.js";
import { DomainError, NotFoundError } from "../src/shared/errors.js";

// Implementações falsas das portas de saída: o caso de uso é testado sem banco e sem HTTP.
class FakeCreditRequestRepository implements CreditRequestRepository {
  saved: CreditRequest[] = [];

  async save(request: CreditRequest) {
    this.saved.push(request);
  }

  async findPendingByEnterpriseDocument(document: string) {
    return this.saved.find((r) => r.enterprise.document === document && r.status === "PENDING") ?? null;
  }

  async findAll() {
    return this.saved;
  }
}

const accounts: AccountLookup = {
  exists: async (accountId) => accountId === "1",
};

function validCommand(overrides: Partial<CreateSolidarityCreditCommand> = {}): CreateSolidarityCreditCommand {
  return {
    accountId: "1",
    enterprise: {
      name: "Cooperativa de Costura Mãos Unidas",
      document: "12.345.678/0001-90",
      activity: "Costura",
      membersCount: 4,
    },
    amountInCents: 300_000,
    installments: 12,
    purpose: "Compra de duas máquinas de costura industriais",
    ...overrides,
  };
}

describe("CreateSolidarityCreditUseCase", () => {
  let repository: FakeCreditRequestRepository;
  let useCase: CreateSolidarityCreditUseCase;

  beforeEach(() => {
    repository = new FakeCreditRequestRepository();
    useCase = new CreateSolidarityCreditUseCase(repository, accounts);
  });

  it("registra a solicitação com status PENDING", async () => {
    const result = await useCase.execute(validCommand());

    assert.equal(result.status, "PENDING");
    assert.equal(result.amountInCents, 300_000);
    assert.equal(repository.saved.length, 1);
  });

  it("falha se a conta não existir", async () => {
    await assert.rejects(() => useCase.execute(validCommand({ accountId: "99" })), NotFoundError);
    assert.equal(repository.saved.length, 0);
  });

  it("não permite duas solicitações em análise para o mesmo empreendimento", async () => {
    await useCase.execute(validCommand());

    await assert.rejects(() => useCase.execute(validCommand()), DomainError);
  });

  it("exige pelo menos 2 integrantes", async () => {
    const command = validCommand();
    command.enterprise.membersCount = 1;

    await assert.rejects(() => useCase.execute(command), DomainError);
  });

  it("respeita os limites de valor", async () => {
    await assert.rejects(() => useCase.execute(validCommand({ amountInCents: 5_000 })), DomainError);
    await assert.rejects(() => useCase.execute(validCommand({ amountInCents: 2_500_000 })), DomainError);
  });

  it("limita o valor a R$ 5.000,00 por integrante", async () => {
    // 4 integrantes -> limite de R$ 20.000,00; com 2 integrantes o limite cai para R$ 10.000,00
    const command = validCommand({ amountInCents: 1_200_000 });
    command.enterprise.membersCount = 2;

    await assert.rejects(() => useCase.execute(command), DomainError);
  });

  it("valida o número de parcelas", async () => {
    await assert.rejects(() => useCase.execute(validCommand({ installments: 0 })), DomainError);
    await assert.rejects(() => useCase.execute(validCommand({ installments: 25 })), DomainError);
  });
});
