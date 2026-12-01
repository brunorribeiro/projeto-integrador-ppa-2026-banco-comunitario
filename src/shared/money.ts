// Valores monetários são guardados em centavos (inteiros) para evitar
// erros de arredondamento de ponto flutuante. A API trabalha em reais.
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}
