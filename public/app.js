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

function showMessage(element, text, ok) {
  element.textContent = text;
  element.className = ok ? "message ok" : "message error";
}

async function loadAccounts() {
  const accounts = await request("/accounts");

  document.getElementById("accounts").innerHTML = accounts
    .map((a) => `<tr><td>${a.id}</td><td>${a.holderName}</td><td>${a.document}</td><td>${currency.format(a.balance)}</td></tr>`)
    .join("");

  const options = accounts.map((a) => `<option value="${a.id}">${a.id} - ${a.holderName}</option>`).join("");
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

loadAccounts();
