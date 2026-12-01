// Dados de entrada em formato inválido (ex.: valor que não é número).
export class ValidationError extends Error {}

// Regra de negócio violada (ex.: depósito com valor negativo).
export class DomainError extends Error {}

export class NotFoundError extends Error {}
