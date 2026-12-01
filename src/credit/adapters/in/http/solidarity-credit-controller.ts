import { Router, type Request, type Response } from "express";
import { ValidationError } from "../../../../shared/errors.js";
import { fromCents, toCents } from "../../../../shared/money.js";
import type {
  CreateSolidarityCreditApplication,
  CreateSolidarityCreditCommand,
  SolidarityCreditOutput,
} from "../../../application/ports/in/create-solidarity-credit-application.js";
import type { ListSolidarityCreditsApplication } from "../../../application/ports/in/list-solidarity-credits-application.js";

// Adaptador de entrada (driving adapter): traduz HTTP para chamadas às portas de entrada.
export class SolidarityCreditController {
  constructor(
    private readonly createSolidarityCredit: CreateSolidarityCreditApplication,
    private readonly listSolidarityCredits: ListSolidarityCreditsApplication,
  ) {}

  routes(): Router {
    const router = Router();
    router.post("/", this.create);
    router.get("/", this.list);
    return router;
  }

  private create = async (request: Request, response: Response) => {
    const command = parseCommand(request.body);
    const result = await this.createSolidarityCredit.execute(command);
    response.status(201).json(toResponse(result));
  };

  private list = async (_request: Request, response: Response) => {
    const results = await this.listSolidarityCredits.execute();
    response.json(results.map(toResponse));
  };
}

function parseCommand(body: unknown): CreateSolidarityCreditCommand {
  const data = (body ?? {}) as Record<string, any>;
  const enterprise = (data.enterprise ?? {}) as Record<string, any>;

  const isText = (value: unknown) => typeof value === "string";
  const isNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value);

  if (
    !isText(data.accountId) ||
    !isText(enterprise.name) ||
    !isText(enterprise.document) ||
    !isText(enterprise.activity) ||
    !isNumber(enterprise.membersCount) ||
    !isNumber(data.amount) ||
    !isNumber(data.installments) ||
    !isText(data.purpose)
  ) {
    throw new ValidationError(
      "Campos obrigatórios: accountId, enterprise { name, document, activity, membersCount }, amount, installments e purpose",
    );
  }

  return {
    accountId: data.accountId,
    enterprise: {
      name: enterprise.name,
      document: enterprise.document,
      activity: enterprise.activity,
      membersCount: enterprise.membersCount,
    },
    amountInCents: toCents(data.amount),
    installments: data.installments,
    purpose: data.purpose,
  };
}

function toResponse(result: SolidarityCreditOutput) {
  const { amountInCents, ...rest } = result;
  return { ...rest, amount: fromCents(amountInCents) };
}
