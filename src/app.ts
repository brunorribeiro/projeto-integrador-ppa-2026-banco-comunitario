import express from "express";
import type { DatabaseSync } from "node:sqlite";
import { AccountController } from "./accounts/account-controller.js";
import { AccountService } from "./accounts/account-service.js";
import { SqliteAccountRepository } from "./accounts/sqlite-account-repository.js";
import { SolidarityCreditController } from "./credit/adapters/in/http/solidarity-credit-controller.js";
import { AccountLookupAdapter } from "./credit/adapters/out/accounts/account-lookup-adapter.js";
import { CreditRequestRepositoryImpl } from "./credit/adapters/out/persistence/credit-request-repository-impl.js";
import { CreateSolidarityCreditUseCase } from "./credit/application/create-solidarity-credit-use-case.js";
import { ListSolidarityCreditsUseCase } from "./credit/application/list-solidarity-credits-use-case.js";
import { errorHandler } from "./shared/error-handler.js";

export function createApp(db: DatabaseSync) {
  // Contas (camadas)
  const accountRepository = new SqliteAccountRepository(db);
  const accountService = new AccountService(accountRepository);
  const accountController = new AccountController(accountService);

  // Crédito solidário (hexagonal): adaptadores de saída -> casos de uso -> adaptador de entrada
  const creditRequestRepository = new CreditRequestRepositoryImpl(db);
  const accountLookup = new AccountLookupAdapter(accountRepository);
  const createSolidarityCredit = new CreateSolidarityCreditUseCase(creditRequestRepository, accountLookup);
  const listSolidarityCredits = new ListSolidarityCreditsUseCase(creditRequestRepository);
  const solidarityCreditController = new SolidarityCreditController(createSolidarityCredit, listSolidarityCredits);

  const app = express();
  app.use(express.json());
  app.use(express.static("public"));

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/accounts", accountController.routes());
  app.use("/credit/solidarity", solidarityCreditController.routes());

  app.use(errorHandler);

  return app;
}
