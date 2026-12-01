import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/shared/database.js";

let server: Server;
let baseUrl: string;

before(() => {
  server = createApp(openDatabase(":memory:")).listen(0);
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

after(() => {
  server.close();
});

describe("API", () => {
  it("GET /health", async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  });

  it("GET /accounts lista as contas", async () => {
    const response = await fetch(`${baseUrl}/accounts`);
    const accounts = await response.json();

    assert.equal(response.status, 200);
    assert.ok(accounts.length > 0);
  });

  it("POST /accounts/:id/deposits atualiza o saldo", async () => {
    const before = await (await fetch(`${baseUrl}/accounts/3`)).json();

    const response = await fetch(`${baseUrl}/accounts/3/deposits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 50.25 }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.account.balance, before.balance + 50.25);
  });

  it("POST /accounts/:id/deposits rejeita valor negativo", async () => {
    const response = await fetch(`${baseUrl}/accounts/1/deposits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: -10 }),
    });

    assert.equal(response.status, 422);
  });

  it("POST /accounts/:id/deposits retorna 404 para conta inexistente", async () => {
    const response = await fetch(`${baseUrl}/accounts/999/deposits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 10 }),
    });

    assert.equal(response.status, 404);
  });

  it("POST /credit/solidarity registra a solicitação", async () => {
    const response = await fetch(`${baseUrl}/credit/solidarity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(creditBody()),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.status, "PENDING");
    assert.equal(body.amount, 3000);

    const list = await (await fetch(`${baseUrl}/credit/solidarity`)).json();
    assert.ok(list.some((item: { id: string }) => item.id === body.id));
  });

  it("POST /credit/solidarity retorna 400 quando faltam campos", async () => {
    const response = await fetch(`${baseUrl}/credit/solidarity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId: "1" }),
    });

    assert.equal(response.status, 400);
  });

  it("POST /credit/solidarity retorna 422 quando uma regra é violada", async () => {
    const response = await fetch(`${baseUrl}/credit/solidarity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...creditBody(), amount: 50 }),
    });

    assert.equal(response.status, 422);
  });
});

function creditBody() {
  return {
    accountId: "2",
    enterprise: {
      name: "Horta Comunitária Bom Jardim",
      document: "98.765.432/0001-10",
      activity: "Agricultura urbana",
      membersCount: 6,
    },
    amount: 3000,
    installments: 10,
    purpose: "Sistema de irrigação e sementes para a próxima safra",
  };
}
