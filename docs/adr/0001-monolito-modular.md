# ADR-0001 — Organizar a API como monólito modular, com módulos por área de negócio

**Status:** Accepted

## Contexto

O Banco Comunitário oferece serviços com assuntos bem diferentes: contas, crédito, pagamentos e prestação de contas. Cada um tem suas próprias regras e evolui em ritmos diferentes (as regras de crédito, por exemplo, são revistas pelo conselho gestor com frequência).

Ao mesmo tempo:

- o projeto é desenvolvido por uma pessoa, dentro do prazo de um semestre;
- o volume de uso de um banco comunitário é pequeno (centenas ou poucos milhares de correntistas);
- uma das restrições é que o sistema rode com infraestrutura simples e barata, inclusive na máquina de quem for avaliar o projeto (ASR-06);
- não existe necessidade de escalar ou implantar partes do sistema de forma independente.

Alternativas consideradas:

1. **Monólito sem divisão interna** (pastas `controllers/`, `services/`, `repositories/`): simples no início, mas mistura assuntos diferentes nas mesmas pastas e dificulta enxergar o domínio.
2. **Microserviços** (um serviço por área): dá independência de implantação e escala, mas traz rede entre serviços, consistência distribuída, várias implantações e monitoramento — custos que não se justificam com os drivers atuais.
3. **Monólito modular**: uma única aplicação, dividida internamente por área de negócio.

## Decisão

A API será uma única aplicação Node.js (um processo, um artefato de implantação), com o código organizado em módulos por área de negócio dentro de `src/`: `accounts`, `credit` e, futuramente, `payments` e `reports`.

Regras para manter as fronteiras:

- cada módulo é dono das suas tabelas; um módulo não lê nem grava tabelas de outro;
- quando um módulo precisa de informação de outro, usa uma interface (por exemplo, o crédito consulta contas pela porta `AccountLookup`);
- o que é realmente compartilhado (erros, conexão com o banco, conversão de valores) fica em `shared/`;
- a ligação entre os módulos acontece apenas em `src/app.ts`.

## Consequências

**Positivas**

- Uma só implantação e um só processo para executar e depurar.
- Chamadas entre módulos são chamadas de função, sem latência de rede nem falhas parciais.
- A estrutura de pastas mostra o domínio ("arquitetura gritante"), facilitando localizar onde uma mudança deve ser feita.
- As fronteiras deixam aberta a possibilidade de extrair um módulo como serviço independente no futuro, se aparecer um driver para isso.

**Negativas**

- Todos os módulos escalam juntos; não é possível dar mais recursos só para o crédito.
- Uma falha grave (por exemplo, falta de memória) derruba todos os serviços ao mesmo tempo.
- As fronteiras entre módulos dependem de disciplina: nada no TypeScript impede um módulo de importar a classe interna de outro. Revisão de código ou uma ferramenta de lint de dependências seriam necessárias em uma equipe maior.
- O banco de dados é compartilhado fisicamente entre os módulos, o que gera acoplamento operacional.
