# Banco Comunitário API

Projeto Integrador da disciplina de Princípios e Padrões de Arquitetura.

API de um banco comunitário: um serviço financeiro solidário voltado para comunidades de baixa renda, com abertura de conta, depósitos, crédito para empreendimentos solidários e prestação de contas para a comunidade.

## Tecnologias

- Node.js 20 ou superior
- TypeScript
- Express 5
- tsx (execução em desenvolvimento)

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

## Como testar

Com a API rodando, em outro terminal:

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

As rotas GET também podem ser abertas direto no navegador.

Para verificar os tipos sem gerar build:

```bash
npm run typecheck
```

## Rotas

| Método | Rota        | Descrição                         |
| ------ | ----------- | --------------------------------- |
| GET    | `/`         | Identificação da API              |
| GET    | `/health`   | Verifica se a API está no ar      |
| GET    | `/accounts` | Lista contas (dados fixos, mock)  |
