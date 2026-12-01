import type { SolidarityCreditOutput } from "./ports/in/create-solidarity-credit-application.js";
import type { ListSolidarityCreditsApplication } from "./ports/in/list-solidarity-credits-application.js";
import type { CreditRequestRepository } from "./ports/out/credit-request-repository.js";
import { toOutput } from "./create-solidarity-credit-use-case.js";

export class ListSolidarityCreditsUseCase implements ListSolidarityCreditsApplication {
  constructor(private readonly creditRequests: CreditRequestRepository) {}

  async execute(): Promise<SolidarityCreditOutput[]> {
    const requests = await this.creditRequests.findAll();
    return requests.map(toOutput);
  }
}
