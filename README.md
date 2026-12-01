# Banco Comunitário API

Projeto Integrador da disciplina de Princípios e Padrões de Arquitetura.

API de um banco comunitário: um serviço financeiro solidário voltado para comunidades de baixa renda. Nesta versão a API permite consultar contas, fazer depósitos e solicitar crédito para empreendimentos solidários.

## Documentação

- [Arquitetura: visão, diagramas C4 e ADRs](docs/arquitetura.md)
- [Crédito solidário em Arquitetura Hexagonal](docs/arquitetura-hexagonal.md)
- [Possíveis evoluções da arquitetura](docs/evolucao-da-arquitetura.md)

## Tecnologias

- Node.js 22.13 ou superior (usa o SQLite embutido no Node, `node:sqlite`)
- TypeScript
- Express 5
- tsx (execução em desenvolvimento)
- SQLite via `node:sqlite` (não precisa instalar banco de dados)
- node:test (testes automatizados, nativo do Node)

## Como instalar

```bash
npm install
```

## Como executar

Modo desenvolvimento (reinicia ao salvar arquivos):

```bash
npm run dev
```

Versão compilada:

```bash
npm run build
npm start
```

A API sobe em `http://localhost:3000`. Para usar outra porta, defina a variável `PORT`.

Na primeira execução o banco SQLite é criado automaticamente em `data/banco-comunitario.db`, já com três contas de exemplo. Para voltar ao estado inicial, basta apagar a pasta `data/`. O caminho do arquivo pode ser alterado com a variável `DATABASE_PATH`.

## Cliente web

Com a API rodando, abra `http://localhost:3000` no navegador. É uma página simples (HTML + JavaScript, sem framework) que consome a API: lista as contas, permite fazer depósitos e solicitar crédito solidário.

## Como testar

Testes automatizados (regras de domínio e rotas HTTP):

```bash
npm test
```

Testes manuais com a API rodando, em outro terminal:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/accounts
```

Respostas esperadas:

```json
{ "status": "ok" }
```

```json
[
  { "id": "1", "holderName": "Maria da Silva", "document": "123.456.789-00", "balance": 350 },
  ...
]
```

Depósito:

```bash
curl -X POST http://localhost:3000/accounts/1/deposits -H "Content-Type: application/json" -d "{\"amount\": 50}"
```

As rotas GET também podem ser abertas direto no navegador. O arquivo `requests.http` tem exemplos de todas as rotas para usar com a extensão REST Client do VS Code.

Para verificar os tipos sem gerar build:

```bash
npm run typecheck
```

## Rotas

| Método | Rota                      | Descrição                          |
| ------ | ------------------------- | ---------------------------------- |
| GET    | `/health`                 | Verifica se a API está no ar       |
| GET    | `/accounts`               | Lista as contas                    |
| GET    | `/accounts/:id`           | Consulta uma conta                 |
| POST   | `/accounts/:id/deposits`  | Registra um depósito na conta      |
| POST   | `/credit/solidarity`      | Solicita crédito solidário         |
| GET    | `/credit/solidarity`      | Lista as solicitações de crédito   |

Valores monetários são enviados e retornados em reais (`50.25`), mas guardados internamente em centavos para evitar erros de arredondamento.

Erros seguem o formato `{ "error": "mensagem" }`:

- `400` dados de entrada inválidos
- `404` recurso não encontrado
- `422` regra de negócio violada (ex.: depósito negativo)

## Organização do código

O código é organizado por módulo de negócio (monólito modular). O módulo de contas usa camadas; o módulo de crédito usa Arquitetura Hexagonal (veja [docs/arquitetura-hexagonal.md](docs/arquitetura-hexagonal.md)).

```
src/
  app.ts                  monta a aplicação e liga as dependências
  server.ts               abre o banco e sobe o servidor HTTP
  accounts/               módulo de contas (camadas)
    account-controller.ts       apresentação: rotas HTTP
    account-service.ts          aplicação
    account.ts                  domínio: entidade Conta e suas regras
    account-repository.ts       contrato de acesso a dados
    sqlite-account-repository.ts      implementação com SQLite
    in-memory-account-repository.ts   implementação em memória (testes)
  credit/                 módulo de crédito (hexagonal)
    domain/                     CreditRequest, SolidarityEnterprise
    application/                casos de uso
      ports/in/                 portas de entrada
      ports/out/                portas de saída
    adapters/
      in/http/                  SolidarityCreditController
      out/persistence/          CreditRequestRepositoryImpl (SQLite)
      out/accounts/             AccountLookupAdapter
  shared/                 banco de dados, erros e conversão de valores
public/                   cliente web
test/                     testes automatizados
docs/                     documentação de arquitetura
```
