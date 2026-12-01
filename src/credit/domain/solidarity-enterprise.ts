import { DomainError } from "../../shared/errors.js";

export const MIN_MEMBERS = 2;

export interface SolidarityEnterpriseProps {
  name: string;
  document: string;
  activity: string;
  membersCount: number;
}

// Empreendimento da economia solidária: grupo de pessoas que trabalha de
// forma coletiva (cooperativa, associação, grupo informal de produção).
export class SolidarityEnterprise {
  readonly name: string;
  readonly document: string;
  readonly activity: string;
  readonly membersCount: number;

  constructor(props: SolidarityEnterpriseProps) {
    if (props.name.trim().length < 3) {
      throw new DomainError("Informe o nome do empreendimento");
    }
    if (props.document.trim() === "") {
      throw new DomainError("Informe o documento (CNPJ ou CPF do responsável) do empreendimento");
    }
    if (props.activity.trim() === "") {
      throw new DomainError("Informe a atividade do empreendimento");
    }
    if (!Number.isInteger(props.membersCount) || props.membersCount < MIN_MEMBERS) {
      throw new DomainError(`Um empreendimento solidário deve ter pelo menos ${MIN_MEMBERS} integrantes`);
    }

    this.name = props.name.trim();
    this.document = props.document.trim();
    this.activity = props.activity.trim();
    this.membersCount = props.membersCount;
  }
}
