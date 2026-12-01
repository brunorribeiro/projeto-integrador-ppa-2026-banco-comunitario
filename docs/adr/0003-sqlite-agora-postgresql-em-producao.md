# ADR-0003 — Usar SQLite embutido na fase atual, com PostgreSQL como banco de produção

**Status:** Accepted

## Contexto

A partir da etapa de Arquitetura Hexagonal, a solicitação de crédito precisa ser gravada em banco de dados. Os saldos das contas e as movimentações também precisam sobreviver a reinícios da aplicação.

Forças envolvidas:

- **Restrição de execução simples**: o projeto precisa rodar na máquina do avaliador e na apresentação com `npm install` e `npm run dev`, sem instalar ou configurar um servidor de banco (restrição registrada na Entrega 1).
- **Integridade dos dados** (ASR-01): saldo e movimentação precisam ser gravados juntos, com transação.
- **Produção real**: um banco comunitário em operação precisa de backup, acesso concorrente de vários atendentes, replicação e ferramentas de administração. O PostgreSQL atende bem esses pontos e é gratuito.
- O Node.js 22 traz o módulo `node:sqlite`, que dispensa bibliotecas nativas ou instalação.

Alternativas consideradas:

1. **PostgreSQL desde já, via Docker**: mais próximo de produção, mas exige Docker instalado e em execução, o que aumenta o risco de falha na apresentação e na avaliação.
2. **Continuar em memória**: zero configuração, mas perde os dados a cada reinício e não atende ao requisito de persistência.
3. **SQLite com a biblioteca `better-sqlite3`**: madura, mas depende de compilação nativa, que pode falhar em algumas máquinas Windows.
4. **SQLite com `node:sqlite`**: sem dependências, arquivo único, suporta transações.

## Decisão

Na fase acadêmica, a persistência usa **SQLite pelo módulo `node:sqlite`**, em um arquivo (`data/banco-comunitario.db`) criado automaticamente na primeira execução, já com contas de exemplo. Os testes usam o SQLite em memória (`:memory:`).

O **PostgreSQL** é o banco previsto para produção. Para que a troca seja barata:

- todo acesso a dados passa por interfaces de repositório (`AccountRepository`, `CreditRequestRepository`);
- os métodos dessas interfaces são assíncronos (`Promise`), compatíveis com drivers de PostgreSQL;
- o SQL usado é simples e padrão;
- cada módulo tem suas próprias tabelas, o que permite separá-las em schemas no PostgreSQL.

## Consequências

**Positivas**

- Instalação e execução sem nenhum passo extra; o banco é só um arquivo.
- Transações garantem que saldo e movimentação são gravados juntos.
- A migração para PostgreSQL fica restrita aos adaptadores de persistência e a `app.ts`.

**Negativas**

- O SQLite permite apenas uma escrita por vez; não serve para vários atendentes gravando ao mesmo tempo em produção.
- O módulo `node:sqlite` ainda é marcado como experimental no Node.js 22 (o aviso é ocultado nos scripts com `--disable-warning=ExperimentalWarning`) e exige Node.js 22.13 ou superior.
- O esquema é criado com `CREATE TABLE IF NOT EXISTS`, sem ferramenta de migrações. Alterar uma tabela já existente exigirá adotar uma ferramenta de migração junto com a ida para o PostgreSQL.
- Há diferenças entre os dialetos (tipos de data, booleanos, `RETURNING`) que precisarão ser revisadas na migração.
