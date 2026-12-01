const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error ?? "Erro na requisição");
  }
  return body;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function showMessage(element, text, ok) {
  element.textContent = text;
  element.className = ok ? "message ok" : "message error";
}

async function loadAccounts() {
  const accounts = await request("/accounts");

  document.getElementById("accounts").innerHTML = accounts
    .map((a) => `<tr><td>${a.id}</td><td>${escapeHtml(a.holderName)}</td><td>${escapeHtml(a.document)}</td><td>${currency.format(a.balance)}</td></tr>`)
    .join("");

  const options = accounts.map((a) => `<option value="${a.id}">${a.id} - ${escapeHtml(a.holderName)}</option>`).join("");
  document.querySelectorAll("select[name=accountId]").forEach((select) => {
    select.innerHTML = options;
  });
}

document.getElementById("deposit-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const message = document.getElementById("deposit-message");

  try {
    const result = await request(`/accounts/${form.get("accountId")}/deposits`, {
      method: "POST",
      body: JSON.stringify({ amount: Number(form.get("amount")) }),
    });
    showMessage(message, `Depósito realizado. Novo saldo: ${currency.format(result.account.balance)}`, true);
    event.target.reset();
    await loadAccounts();
  } catch (error) {
    showMessage(message, error.message, false);
  }
});

const statusLabels = { PENDING: "Em análise", APPROVED: "Aprovado", REJECTED: "Recusado" };

async function loadCredits() {
  const credits = await request("/credit/solidarity");
  document.getElementById("credits").innerHTML = credits
    .map((c) => `<tr><td>${escapeHtml(c.enterprise.name)}</td><td>${c.accountId}</td><td>${currency.format(c.amount)}</td><td>${c.installments}x</td><td>${statusLabels[c.status] ?? c.status}</td></tr>`)
    .join("");
}

document.getElementById("credit-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const message = document.getElementById("credit-message");

  try {
    await request("/credit/solidarity", {
      method: "POST",
      body: JSON.stringify({
        accountId: form.get("accountId"),
        enterprise: {
          name: form.get("name"),
          document: form.get("document"),
          activity: form.get("activity"),
          membersCount: Number(form.get("membersCount")),
        },
        amount: Number(form.get("amount")),
        installments: Number(form.get("installments")),
        purpose: form.get("purpose"),
      }),
    });
    showMessage(message, "Solicitação registrada e enviada para análise.", true);
    event.target.reset();
    await loadCredits();
  } catch (error) {
    showMessage(message, error.message, false);
  }
});

loadAccounts();
loadCredits();
