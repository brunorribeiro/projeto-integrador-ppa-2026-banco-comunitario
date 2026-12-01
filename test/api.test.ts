import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";

let server: Server;
let baseUrl: string;

before(() => {
  server = createApp().listen(0);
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
});
