# Banco Comunitário API

Projeto Integrador da disciplina de Princípios e Padrões de Arquitetura.

API de um banco comunitário: um serviço financeiro solidário voltado para comunidades de baixa renda, com abertura de conta, depósitos, crédito para empreendimentos solidários e prestação de contas para a comunidade.

## Tecnologias

- Node.js 20 ou superior
- TypeScript
- Express 5
- tsx (execução em desenvolvimento)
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

## Cliente web

Com a API rodando, abra `http://localhost:3000` no navegador. É uma página simples (HTML + JavaScript, sem framework) que consome a API: lista as contas e permite fazer depósitos.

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

Valores monetários são enviados e retornados em reais (`50.25`), mas guardados internamente em centavos para evitar erros de arredondamento.

Erros seguem o formato `{ "error": "mensagem" }`:

- `400` dados de entrada inválidos
- `404` recurso não encontrado
- `422` regra de negócio violada (ex.: depósito negativo)

## Organização do código

O código é organizado por módulo de negócio e, dentro de cada módulo, em camadas:

```
src/
  app.ts                  monta a aplicação e liga as dependências
  server.ts               sobe o servidor HTTP
  accounts/
    account-controller.ts     apresentação: rotas HTTP, entrada e saída em JSON
    account-service.ts        aplicação: coordena os casos de uso
    account.ts                domínio: entidade Conta e suas regras
    account-repository.ts     contrato de acesso a dados
    in-memory-account-repository.ts   infraestrutura: dados em memória
  shared/                 erros, tratamento de erros e conversão de valores
public/                   cliente web
test/                     testes automatizados
```
