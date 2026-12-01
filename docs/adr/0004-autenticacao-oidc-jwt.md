# ADR-0004 — Autenticar usuários com um provedor OpenID Connect e autorizar por perfil com JWT

**Status:** Proposed

## Contexto

Hoje a API não tem autenticação: qualquer cliente pode consultar contas e solicitar crédito. Isso foi uma decisão adiada de propósito na Entrega 1, mas um banco comunitário em operação não pode funcionar assim.

Forças envolvidas:

- **Segurança e LGPD** (ASR-05): dados pessoais e financeiros só podem ser vistos pelo titular da conta e pelos funcionários autorizados. O cenário de segurança da Entrega 1 exige que 100% dos acessos indevidos sejam negados e registrados.
- **Perfis diferentes**: cliente, empreendedor, agente de crédito, administrador e público (prestação de contas). Cada perfil pode fazer coisas diferentes; por exemplo, só o agente de crédito aprova uma solicitação.
- **Vários clientes**: cliente web, aplicativo mobile e portal de transparência devem usar o mesmo mecanismo.
- **Equipe pequena**: implementar cadastro de senha, recuperação de conta, bloqueio por tentativas e autenticação em dois fatores do zero é arriscado e caro.

Alternativas consideradas:

1. **Sessão com cookie e senha gravada na própria API**: simples para uma aplicação web, mas pior para o app mobile e obriga a equipe a cuidar de senhas.
2. **JWT emitido pela própria API**: sem estado no servidor, mas ainda exige implementar todo o ciclo de senhas e proteção de chaves.
3. **Provedor de identidade com OpenID Connect** (por exemplo, Keycloak, que é software livre) emitindo tokens JWT validados pela API.

## Decisão

Proposta:

- O login é delegado a um **provedor de identidade compatível com OpenID Connect** (Keycloak hospedado pelo próprio banco ou pela rede de bancos comunitários).
- Os clientes obtêm um **token de acesso JWT** de curta duração (15 minutos) e o enviam no cabeçalho `Authorization: Bearer`.
- A API valida a assinatura e a validade do token em um **middleware Express**, antes de chegar aos controllers.
- A autorização tem dois níveis:
  - **por perfil** (claim `roles`): por exemplo, `credit:approve` apenas para agentes de crédito;
  - **por dono do recurso**, no caso de uso: um cliente só acessa a própria conta.
- As rotas de prestação de contas continuam públicas.
- Tentativas negadas são registradas em log de auditoria.

## Consequências

**Positivas**

- A API não guarda senhas; recuperação de conta e dois fatores ficam com o provedor.
- O mesmo token serve para web, mobile e integrações.
- Validar um JWT não exige consulta ao banco a cada requisição.
- A regra de "dono do recurso" fica no caso de uso, protegida pela arquitetura hexagonal (o controller passa o usuário autenticado como parte do comando).

**Negativas**

- Mais um componente para hospedar e manter (o provedor de identidade), com impacto na disponibilidade: se ele cair, ninguém consegue fazer login.
- Tokens JWT não podem ser revogados antes de expirar sem um mecanismo extra (lista de bloqueio ou validade curta com refresh token).
- Aumenta a complexidade da execução local e dos testes, que passam a precisar de tokens de teste.
- Exige HTTPS obrigatório em todos os ambientes que não sejam a máquina do desenvolvedor.
