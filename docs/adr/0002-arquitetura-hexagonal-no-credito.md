# ADR-0002 — Adotar Arquitetura Hexagonal no módulo de Crédito e manter camadas no módulo de Contas

**Status:** Accepted

## Contexto

O módulo de crédito concentra as regras de negócio mais importantes e mais sujeitas a mudança do banco: limites de valor, limite por integrante do empreendimento, número de parcelas, impedimento de solicitações duplicadas. Essas regras são decididas pelo conselho gestor e podem mudar a qualquer momento (ASR-02, atributo de modificabilidade).

Além disso, o crédito tem mais dependências externas previstas: persistência, consulta ao módulo de contas e, no futuro, análise de crédito, notificações e integração com a instituição financeira parceira. Precisamos testar as regras sem depender de banco ou HTTP (atributo de testabilidade).

O módulo de contas, por outro lado, ainda é simples (consulta e depósito) e já usa camadas com o repositório atrás de uma interface (Entrega 2).

Alternativas consideradas:

1. **Camadas tradicionais em todo o sistema**: menor custo, mas o caso de uso tende a depender diretamente de detalhes de infraestrutura e é fácil "pular" camadas (controller acessando repositório).
2. **Hexagonal em todos os módulos**: consistência total, mas com custo de interfaces e arquivos extras em módulos que hoje não precisam disso.
3. **Clean Architecture completa** (entidades, casos de uso, interface adapters, frameworks): mesmo princípio da hexagonal, porém com mais camadas nomeadas do que o projeto precisa.

## Decisão

O módulo `credit` segue Ports and Adapters:

- **domínio** (`domain/`): `CreditRequest` e `SolidarityEnterprise`, sem nenhuma dependência externa;
- **portas de entrada** (`application/ports/in/`): `CreateSolidarityCreditApplication` e `ListSolidarityCreditsApplication`;
- **casos de uso** (`application/`): implementam as portas de entrada;
- **portas de saída** (`application/ports/out/`): `CreditRequestRepository` e `AccountLookup`;
- **adaptadores** (`adapters/in` e `adapters/out`): controller HTTP, repositório SQLite e adaptador para o módulo de contas.

As dependências apontam sempre para dentro. A ligação entre as classes concretas é feita somente em `src/app.ts`, por injeção de dependência no construtor.

O módulo `accounts` permanece em camadas. Se ele ganhar mais regras ou integrações (saque, pagamento de contas, benefícios), será migrado para o mesmo modelo.

## Consequências

**Positivas**

- As regras de crédito podem ser alteradas e testadas sem tocar em HTTP ou SQL.
- O caso de uso é testado com implementações falsas das portas, sem banco e sem servidor (os testes rodam em cerca de 1 segundo).
- A troca de tecnologia (SQLite → PostgreSQL, ou um novo canal de entrada como fila de mensagens) exige apenas um novo adaptador.
- O controller não consegue acessar o banco diretamente, porque só conhece a porta de entrada.

**Negativas**

- Mais arquivos e interfaces: uma funcionalidade de crédito envolve cerca de oito arquivos, contra quatro no módulo de contas.
- Há conversões entre formatos (JSON → comando → entidade → linha da tabela → saída), o que gera código repetitivo.
- O projeto passa a ter dois estilos internos (camadas e hexagonal), o que reduz a integridade conceitual e exige explicar a diferença para quem chega ao código.
- A organização de pastas da hexagonal não é padronizada; a convenção escolhida (`ports/in`, `ports/out`, `adapters/in`, `adapters/out`) precisa ser documentada e seguida.
