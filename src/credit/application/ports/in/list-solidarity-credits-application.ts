import type { SolidarityCreditOutput } from "./create-solidarity-credit-application.js";

export interface ListSolidarityCreditsApplication {
  execute(): Promise<SolidarityCreditOutput[]>;
}
