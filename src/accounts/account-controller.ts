import { Router, type Request, type Response } from "express";
import { ValidationError } from "../shared/errors.js";
import { fromCents, toCents } from "../shared/money.js";
import type { Account } from "./account.js";
import type { AccountService } from "./account-service.js";

export class AccountController {
  constructor(private readonly service: AccountService) {}

  routes(): Router {
    const router = Router();
    router.get("/", this.list);
    router.get("/:id", this.getById);
    router.post("/:id/deposits", this.deposit);
    return router;
  }

  private list = async (_request: Request, response: Response) => {
    const accounts = await this.service.list();
    response.json(accounts.map(toResponse));
  };

  private getById = async (request: Request<{ id: string }>, response: Response) => {
    const account = await this.service.getById(request.params.id);
    response.json(toResponse(account));
  };

  private deposit = async (request: Request<{ id: string }>, response: Response) => {
    const amount = request.body?.amount;
    if (typeof amount !== "number" || !Number.isFinite(amount)) {
      throw new ValidationError("Informe o campo 'amount' com o valor do depósito em reais");
    }

    const { account, transaction } = await this.service.deposit(request.params.id, toCents(amount));

    response.status(201).json({
      transactionId: transaction.id,
      type: transaction.type,
      amount: fromCents(transaction.amountInCents),
      createdAt: transaction.createdAt,
      account: toResponse(account),
    });
  };
}

function toResponse(account: Account) {
  return {
    id: account.id,
    holderName: account.holderName,
    document: account.document,
    balance: fromCents(account.balance),
  };
}
