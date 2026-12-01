import express from "express";

export const app = express();

app.use(express.json());

// Dados fixos apenas para a primeira entrega. Serão substituídos por um repositório.
const accounts = [
  { id: "1", holderName: "Maria da Silva", document: "123.456.789-00", balance: 350.0 },
  { id: "2", holderName: "João Pereira", document: "987.654.321-00", balance: 1200.5 },
  { id: "3", holderName: "Ana Souza", document: "456.789.123-00", balance: 0 },
];

app.get("/", (_request, response) => {
  response.json({ message: "Banco Comunitário API" });
});

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/accounts", (_request, response) => {
  response.json(accounts);
});
