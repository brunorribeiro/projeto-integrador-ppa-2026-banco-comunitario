# Possíveis evoluções da arquitetura

Pesquisa sobre como o Banco Comunitário poderia evoluir a partir da arquitetura atual: uma API Node.js/Express em monólito modular, com o módulo de contas em camadas, o módulo de crédito em hexagonal e persistência em SQLite (ver [arquitetura.md](arquitetura.md)).

![Arquitetura evoluída](diagramas/arquitetura-evoluida.svg)

## 1. Segurança de APIs

Hoje a API não tem autenticação, roda em HTTP simples e aceita qualquer quantidade de requisições. Para um banco que guarda dados pessoais e financeiros de pessoas em situação de vulnerabilidade, esses são os três primeiros pontos a resolver.

### 1.1 HTTPS / TLS

**Problema que resolve.** Sem TLS, tudo trafega em texto puro: CPF, saldo, valores de crédito e, no futuro, tokens de acesso. Qualquer pessoa na mesma rede (por exemplo, um Wi-Fi público ou compartilhado no bairro) pode ler ou alterar as requisições. O TLS garante confidencialidade, integridade e a autenticidade do servidor.

**Onde entra na arquitetura.** Na borda, entre os clientes (web, mobile, portal) e a API. A forma mais simples é colocar um proxy reverso (Nginx ou Caddy) na frente da API para terminar o TLS, com certificado gratuito do Let's Encrypt. A API em si não muda.

**Cuidados e trade-offs.**

- Certificados vencem: é preciso renovação automática, senão o sistema "cai" para os usuários.
- Usar apenas TLS 1.2 ou superior e ativar HSTS para impedir que o navegador volte para HTTP.
- Se o TLS terminar no proxy, o tráfego entre o proxy e a API fica sem criptografia; isso só é aceitável se os dois estiverem na mesma máquina ou rede privada.
- Pequeno custo de processamento e de configuração, irrelevante perto do benefício.

### 1.2 Autenticação com OpenID Connect e autorização com JWT

**Problema que resolve.** Saber **quem** está chamando a API e **o que** essa pessoa pode fazer. Sem isso não é possível cumprir o cenário de segurança da Entrega 1 (100% dos acessos indevidos negados e registrados) nem a LGPD.

**Onde entra na arquitetura.** Conforme o [ADR-0004](adr/0004-autenticacao-oidc-jwt.md):

- um provedor de identidade OpenID Connect (Keycloak) cuida do login e emite um token JWT;
- um middleware Express valida o token antes de chegar aos controllers e rejeita com 401 quando ele falta ou é inválido;
- a autorização por perfil (cliente, agente de crédito, administrador) é verificada no middleware ou no controller, com 403 quando o perfil não tem permissão;
- a regra "o cliente só acessa a própria conta" fica no caso de uso: o controller passa o usuário autenticado dentro do comando, e o núcleo decide. Assim a regra continua testável sem HTTP.

**Cuidados e trade-offs.**

- JWT não pode ser revogado antes de expirar: usar validade curta (cerca de 15 minutos) e refresh token.
- Validar sempre a assinatura e o algoritmo esperado; nunca aceitar `alg: none`.
- O conteúdo do JWT é apenas codificado, não criptografado: não colocar CPF ou saldo nele.
- O provedor de identidade vira um ponto crítico: se ele estiver fora do ar, ninguém consegue entrar.

### 1.3 Rate limiting (limite de requisições)

**Problema que resolve.** Impede tentativas de força bruta, uso abusivo e ataques simples de negação de serviço. Em um banco, também dificulta a varredura de contas (tentar `GET /accounts/1`, `/2`, `/3`... para coletar dados).

**Onde entra na arquitetura.** Em duas camadas possíveis: no proxy reverso / API gateway (limite global por IP) e na própria API, com um middleware como `express-rate-limit`, com limites mais rígidos em rotas sensíveis (login, solicitação de crédito, depósito).

**Cuidados e trade-offs.**

- Em comunidades é comum muitas pessoas usarem a mesma conexão (lan house, Wi-Fi da associação, a própria sede do banco). Limitar só por IP pode bloquear usuários legítimos. Depois da autenticação, o ideal é limitar por usuário.
- Com mais de uma instância da API, o contador precisa ficar em um armazenamento compartilhado (por exemplo, Redis), senão cada instância conta separadamente.
- Limites muito baixos prejudicam a experiência; muito altos não protegem. Exigem monitoramento e ajuste.

## 2. Evolução tecnológica

### 2.1 PostgreSQL com ferramenta de migrações

**Problema que resolve.** O SQLite atende bem a fase acadêmica, mas permite apenas uma escrita por vez e não oferece replicação nem ferramentas de backup contínuo. Com vários atendentes registrando depósitos ao mesmo tempo, isso vira gargalo e risco.

**Onde entra.** Na camada de persistência: novos adaptadores (`PostgresAccountRepository`, `PostgresCreditRequestRepository`) implementando as interfaces de repositório que já existem, e uma ferramenta de migrações (por exemplo, `node-pg-migrate`) no lugar do `CREATE TABLE IF NOT EXISTS`.

**Módulos impactados.** Os adaptadores de saída de `accounts` e `credit`, o `shared/database.ts` e o `app.ts`. Casos de uso, serviços e domínio **não mudam**, porque dependem apenas das interfaces (decisão registrada no [ADR-0003](adr/0003-sqlite-agora-postgresql-em-producao.md)).

**Por que faz sentido.** É gratuito, robusto, muito usado e permite separar as tabelas de cada módulo em schemas diferentes, reforçando as fronteiras do monólito modular.

**Custos e trade-offs.** Um servidor de banco para instalar, atualizar e fazer backup; execução local mais trabalhosa (Docker ou instalação); diferenças de dialeto SQL a revisar.

### 2.2 Keycloak (identidade e acesso)

**Problema que resolve.** Implementar login, recuperação de senha, bloqueio por tentativas e autenticação em dois fatores com segurança é difícil. O Keycloak é um provedor de identidade de código aberto que já faz tudo isso e fala OpenID Connect.

**Onde entra.** Como um contêiner novo, fora da API. Os clientes fazem login nele; a API apenas valida os tokens usando as chaves públicas publicadas pelo Keycloak.

**Módulos impactados.** Um novo middleware de autenticação em `shared/`, os controllers (que passam a repassar o usuário autenticado) e os casos de uso que precisam verificar o dono do recurso. Os clientes web e mobile passam a fazer o fluxo de login.

**Por que faz sentido.** O banco tem perfis bem diferentes (cliente, agente, administrador) e vários canais; centralizar identidade evita que cada canal implemente seu próprio login. É gratuito, o que respeita a restrição de custo.

**Custos e trade-offs.** Mais um serviço para hospedar e manter disponível; curva de aprendizado de configuração (realms, clients, roles); consumo de memória relativamente alto para uma estrutura pequena.

### 2.3 RabbitMQ (mensageria e eventos)

**Problema que resolve.** Algumas tarefas não precisam acontecer durante a requisição do usuário: enviar SMS ou e-mail quando um depósito é feito ou um crédito é aprovado, atualizar os números da prestação de contas, avisar a instituição parceira. Fazer isso de forma síncrona deixa a resposta lenta e faz a operação falhar se o serviço de SMS estiver fora do ar.

**Onde entra.** Os casos de uso publicam eventos de domínio (`DepositoRealizado`, `CreditoSolicitado`, `CreditoAprovado`) por meio de uma nova **porta de saída** `EventPublisher`. Um adaptador implementa essa porta publicando no RabbitMQ. Consumidores separados (um worker de notificações e o módulo de relatórios) tratam os eventos no seu próprio ritmo.

**Módulos impactados.** `credit` e `accounts` (passam a publicar eventos), um novo worker de notificações e o futuro módulo `reports`. Graças à arquitetura hexagonal, o caso de uso só conhece a porta; trocar RabbitMQ por outra tecnologia não afeta o núcleo.

**Por que faz sentido.** Desacopla o banco de serviços externos instáveis (SMS, e-mail, sistemas do parceiro) e absorve picos, como no dia de pagamento de benefícios, quando muitas movimentações acontecem ao mesmo tempo.

**Custos e trade-offs.**

- Mais um componente para operar e monitorar.
- Consistência eventual: a notificação ou o relatório podem chegar alguns segundos depois.
- Mensagens podem ser entregues mais de uma vez; os consumidores precisam ser idempotentes.
- Se o evento for publicado e a gravação no banco falhar (ou o contrário), os dados divergem; resolver isso exige um padrão como o Transactional Outbox.

### 2.4 Observabilidade com OpenTelemetry, Prometheus e Grafana

**Problema que resolve.** Hoje, se a API ficar lenta ou começar a falhar, ninguém fica sabendo até um usuário reclamar. Também não há como verificar os cenários de qualidade definidos na Entrega 1 (por exemplo, "95% das consultas em até 2 segundos").

**Onde entra.** O SDK do OpenTelemetry é carregado na inicialização da API e instrumenta automaticamente Express e o acesso ao banco, gerando métricas (requisições por segundo, latência, taxa de erros) e rastros (o caminho de cada requisição pelos componentes). O Prometheus coleta as métricas, o Grafana mostra painéis e alertas. Os logs passam a ser estruturados em JSON (com Pino) e ligados ao rastro de cada requisição.

**Módulos impactados.** Principalmente `server.ts` (inicialização), `shared/` (logger) e o middleware de erros. Os módulos de negócio não precisam mudar, a não ser para métricas de negócio específicas (por exemplo, quantidade de créditos solicitados por dia).

**Por que faz sentido.** Transforma os atributos de qualidade em números acompanhados continuamente e ajuda a encontrar a causa de problemas. Quando houver mensageria, o rastreamento distribuído mostra o caminho de um evento da API até o worker.

**Custos e trade-offs.** Infraestrutura extra (Prometheus, Grafana, armazenamento); volume de dados de telemetria; cuidado com a LGPD para não registrar CPF ou valores em logs e rastros; risco de criar painéis que ninguém olha.

## 3. Ordem sugerida

1. **HTTPS e PostgreSQL**: pré-requisitos para colocar o sistema em uso real.
2. **Keycloak + JWT e rate limiting**: proteger dados antes de abrir para a comunidade.
3. **Observabilidade**: medir os cenários de qualidade desde o início da operação.
4. **RabbitMQ**: quando entrarem notificações, pagamentos de contas e relatórios automáticos.

Cada passo pode ser feito sem reescrever o núcleo da aplicação, porque as dependências externas já ficam atrás de interfaces (repositórios e portas).
