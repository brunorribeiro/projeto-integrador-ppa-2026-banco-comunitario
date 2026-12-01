# Documentação de arquitetura

## Visão arquitetural

**Escopo.** O Banco Comunitário é o backend de um banco comunitário: um serviço financeiro solidário gerido pela própria comunidade para gerar trabalho e renda em territórios de baixa renda. O sistema completo prevê contas, depósitos, saques, crédito para empreendimentos solidários e para consumo, cartão popular, pagamento de contas, recebimento de benefícios e prestação de contas pública. Nesta versão estão implementados a consulta de contas, o depósito e a solicitação de crédito solidário, além de um cliente web simples.

**Stakeholders principais.** Comunidade atendida (correntistas e empreendedores), conselho gestor do banco (define as regras de crédito e precisa de relatórios confiáveis), agentes de crédito e atendentes, comerciantes locais, parceiros externos (instituição financeira parceira, governo, concessionárias) e a equipe de desenvolvimento.

**Restrições.** Desenvolvimento individual no prazo do semestre; Node.js com TypeScript e Express; custo zero; execução local com poucos comandos e sem instalar banco de dados; respeito à LGPD; integrações com o sistema financeiro real apenas simuladas.

**Características arquiteturais adotadas.**

- Cliente-servidor: API REST com JSON, consumida por um cliente web (e futuramente por app mobile e portal de transparência).
- Monólito modular: um único processo, com módulos por área de negócio (`accounts`, `credit`). Ver [ADR-0001](adr/0001-monolito-modular.md).
- Camadas no módulo de contas e Arquitetura Hexagonal no módulo de crédito. Ver [ADR-0002](adr/0002-arquitetura-hexagonal-no-credito.md).
- Acesso a dados atrás de interfaces de repositório; persistência em SQLite embutido, com PostgreSQL previsto para produção. Ver [ADR-0003](adr/0003-sqlite-agora-postgresql-em-producao.md).
- Valores monetários em centavos (inteiros) e erros de domínio convertidos em códigos HTTP em um único middleware.

## C4 — Nível 1: Contexto

![Diagrama de contexto](c4/c4-1-contexto.svg)

| Elemento | Tipo | Relação com o Banco Comunitário |
| --- | --- | --- |
| Cliente | Pessoa | Consulta saldo, deposita e paga contas |
| Empreendedor solidário | Pessoa | Solicita crédito solidário |
| Agente de crédito | Pessoa | Analisa solicitações e atende clientes |
| Membro da comunidade | Pessoa | Consulta a prestação de contas |
| Concessionárias | Sistema externo | Recebem o repasse dos pagamentos de contas |
| Governo | Sistema externo | Credita aposentadorias e benefícios |
| Serviço de notificações | Sistema externo | Envia avisos por e-mail e SMS |
| Instituição financeira parceira | Sistema externo | Guarda os recursos do fundo do banco |

## C4 — Nível 2: Contêineres

![Diagrama de contêineres](c4/c4-2-conteineres.svg)

| Contêiner | Tecnologia | Responsabilidade | Situação |
| --- | --- | --- | --- |
| Cliente web | HTML, CSS, JavaScript | Telas de contas, depósito e crédito; servido pela API em `/` | Implementado |
| API Banco Comunitário | Node.js 22, TypeScript, Express 5 | Regras de negócio e endpoints REST/JSON | Implementado |
| Banco de dados | SQLite (`node:sqlite`); PostgreSQL em produção | Contas, movimentações e solicitações de crédito | Implementado (SQLite) |
| App mobile | a definir | Saldo, extrato e pagamentos pelo celular | Planejado |
| Portal de transparência | página web | Relatórios públicos de prestação de contas | Planejado |

## C4 — Nível 3: Componentes da API

![Diagrama de componentes](c4/c4-3-componentes-api.svg)

| Componente | Responsabilidade |
| --- | --- |
| `AccountController` | Rotas HTTP de contas e depósito |
| `AccountService` | Coordena consulta e depósito |
| `Account` | Entidade com saldo e regras de depósito |
| `SqliteAccountRepository` | Implementa `AccountRepository`; grava saldo e movimentação na mesma transação |
| `SolidarityCreditController` | Driving adapter HTTP do crédito |
| Casos de uso de crédito | `CreateSolidarityCreditUseCase` e `ListSolidarityCreditsUseCase`, atrás das portas de entrada |
| Domínio de crédito | `CreditRequest` e `SolidarityEnterprise` |
| `CreditRequestRepositoryImpl` | Driven adapter que implementa `CreditRequestRepository` em SQLite |
| `AccountLookupAdapter` | Driven adapter que implementa `AccountLookup` consultando o módulo de contas |
| `errorHandler` | Converte erros em respostas HTTP 400, 404, 422 e 500 |
| `openDatabase` | Abre o banco, cria as tabelas e insere dados de exemplo |

## Decisões arquiteturais (ADRs)

| ADR | Decisão | Status |
| --- | --- | --- |
| [0001](adr/0001-monolito-modular.md) | Organizar a API como monólito modular, com módulos por área de negócio | Accepted |
| [0002](adr/0002-arquitetura-hexagonal-no-credito.md) | Adotar Arquitetura Hexagonal no módulo de Crédito e manter camadas no módulo de Contas | Accepted |
| [0003](adr/0003-sqlite-agora-postgresql-em-producao.md) | Usar SQLite embutido na fase atual, com PostgreSQL como banco de produção | Accepted |
| [0004](adr/0004-autenticacao-oidc-jwt.md) | Autenticar usuários com um provedor OpenID Connect e autorizar por perfil com JWT | Proposed |

Detalhes da funcionalidade em hexagonal: [arquitetura-hexagonal.md](arquitetura-hexagonal.md).
