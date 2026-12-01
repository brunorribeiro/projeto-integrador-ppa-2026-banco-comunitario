# Crédito solidário em Arquitetura Hexagonal

Funcionalidade: **solicitação de crédito para empreendimento solidário** (`POST /credit/solidarity`).

O módulo `src/credit` foi organizado em Ports and Adapters. O objetivo é que as regras de crédito (que mudam com frequência, por decisão do conselho gestor do banco) fiquem isoladas de HTTP, Express e banco de dados.

![Desenho hexagonal](diagramas/hexagonal-credito-solidario.svg)

## Elementos

| Papel | Classe / interface | Arquivo |
| --- | --- | --- |
| Driving adapter | `SolidarityCreditController` | `credit/adapters/in/http/solidarity-credit-controller.ts` |
| Input port | `CreateSolidarityCreditApplication` | `credit/application/ports/in/create-solidarity-credit-application.ts` |
| Use case | `CreateSolidarityCreditUseCase` | `credit/application/create-solidarity-credit-use-case.ts` |
| Domain | `CreditRequest`, `SolidarityEnterprise` | `credit/domain/` |
| Output port | `CreditRequestRepository` | `credit/application/ports/out/credit-request-repository.ts` |
| Output port | `AccountLookup` | `credit/application/ports/out/account-lookup.ts` |
| Driven adapter | `CreditRequestRepositoryImpl` (SQLite) | `credit/adapters/out/persistence/credit-request-repository-impl.ts` |
| Driven adapter | `AccountLookupAdapter` (módulo Contas) | `credit/adapters/out/accounts/account-lookup-adapter.ts` |
| Fonte de dados | SQLite, tabela `credit_requests` | `data/banco-comunitario.db` |

Também existe a porta `ListSolidarityCreditsApplication` com o caso de uso `ListSolidarityCreditsUseCase`, usada por `GET /credit/solidarity`.

## Regras de negócio

Ficam no domínio (`CreditRequest` e `SolidarityEnterprise`) e no caso de uso:

- a conta do responsável precisa existir;
- o empreendimento precisa ter pelo menos 2 integrantes (economia solidária é trabalho coletivo);
- valor entre R$ 100,00 e R$ 20.000,00, limitado a R$ 5.000,00 por integrante;
- de 1 a 24 parcelas;
- a finalidade do crédito deve ser descrita (mínimo de 10 caracteres);
- um empreendimento não pode ter duas solicitações em análise ao mesmo tempo;
- toda solicitação começa com status `PENDING` (em análise).

## Fluxo de uma requisição

1. O cliente envia `POST /credit/solidarity` com os dados em JSON.
2. `SolidarityCreditController` valida o formato, converte reais para centavos e monta um `CreateSolidarityCreditCommand`.
3. O controller chama `execute()` na porta `CreateSolidarityCreditApplication`. Ele não sabe qual classe está do outro lado.
4. `CreateSolidarityCreditUseCase` verifica a conta pela porta `AccountLookup`, cria o `SolidarityEnterprise`, consulta pendências pela porta `CreditRequestRepository`, cria o `CreditRequest` (que valida as regras) e manda salvar.
5. `CreditRequestRepositoryImpl` grava no SQLite.
6. O caso de uso devolve um objeto de saída simples; o controller converte para JSON e responde `201`.

## Regra de dependência

- O domínio não importa nada de fora dele.
- O caso de uso importa apenas o domínio e as interfaces das portas.
- Os adaptadores importam as portas (e o domínio, para converter dados).
- Somente `src/app.ts` conhece as classes concretas e faz a ligação entre elas.

Por isso o caso de uso é testado em `test/credit.test.ts` com implementações falsas das portas de saída, sem banco e sem servidor HTTP.

## Exemplo

```bash
curl -X POST http://localhost:3000/credit/solidarity \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "1",
    "enterprise": {
      "name": "Cooperativa de Costura Mãos Unidas",
      "document": "12.345.678/0001-90",
      "activity": "Costura",
      "membersCount": 4
    },
    "amount": 3000,
    "installments": 12,
    "purpose": "Compra de duas máquinas de costura industriais"
  }'
```
