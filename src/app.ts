import express from "express";
import { AccountController } from "./accounts/account-controller.js";
import { AccountService } from "./accounts/account-service.js";
import { InMemoryAccountRepository } from "./accounts/in-memory-account-repository.js";
import { seedAccounts } from "./accounts/seed.js";
import { errorHandler } from "./shared/error-handler.js";

export function createApp() {
  const accountRepository = new InMemoryAccountRepository(seedAccounts);
  const accountService = new AccountService(accountRepository);
  const accountController = new AccountController(accountService);

  const app = express();
  app.use(express.json());
  app.use(express.static("public"));

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/accounts", accountController.routes());

  app.use(errorHandler);

  return app;
}
