# PRD — ESTOKIO (Versão para Testes Automatizados de QA & Segurança)

**Documento:** Product Requirements Document & Especificação Técnica de Testes (QA / DAST / SAST / E2E)  
**Produto:** ESTOKIO — Smart Business Management (Gestão Inteligente de Inventário e Restauração)  
**Tenant Base:** Restaurante Central · Maputo Hub (`rest-central`) · Moeda padrão: Meticais (`MT`)  

---

## 1. Ambiente, URLs Alvo & Stack Tecnológica

### 1.1 URLs e Porta de Execução
- **Development App URL:** `https://ais-dev-emn3yk4qxp2haos44ruezh-388490504756.europe-west2.run.app`
- **Shared Preview URL:** `https://ais-pre-emn3yk4qxp2haos44ruezh-388490504756.europe-west2.run.app`
- **Servidor Local:** `http://0.0.0.0:3000` (Express + Vite middlewares em desenvolvimento; build estático `dist/` em produção)

### 1.2 Stack Técnica
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `motion/react`, `recharts`, `jspdf`, `html2canvas`, `canvas-confetti`.
- **Backend (`server.ts`):** Node.js + Express (`express.json({ limit: '25mb' })`), `@google/genai` (Gemini API server-side), `firebase-admin` (verificação de ID tokens).
- **Persistência Híbrida (3 camadas):**
  1. **Firebase Firestore + Firebase Auth** (`src/firebase/config.ts`, `src/firebase/firestoreService.ts`, `firestore.rules`)
  2. **Cloud SQL PostgreSQL + Drizzle ORM** (`src/db/schema.ts`, `src/db/users.ts`)
  3. **Browser Storage (`localStorage` / `sessionStorage`)** + fila offline (`src/hooks/useOfflineSync.ts`)
- **Integrações Externas Client-Side:** Google Workspace OAuth via `GoogleAuthProvider` (`signInWithPopup`) para Google Contacts (People API), Google Docs API e Google Calendar API v3 (`src/services/googleWorkspace.ts`).

### 1.3 Breakpoints Responsivos
- **Mobile (`< 768px`):** Layout app nativo com barra inferior (`MobileNavBar`), folha de ação rápida (`QuickActionSheet`) e `JarvisModal`.
- **Tablet (`768px – 1023px`):** Modo Control Room com `DesktopSidebar` colapsada (apenas ícones, `forceCollapsed={true}`) + `DesktopTopBar`.
- **Desktop (`≥ 1024px`):** Modo Control Room completo com `DesktopSidebar` expansível, `DesktopTopBar`, `CommandPaletteModal` (`Ctrl+K` / `/`) e `DesktopJarvisDrawer` (400px).

---

## 2. Personas, Autenticação & Matriz RBAC

### 2.1 Perfis Definidos no Sistema
- **Admin / Superuser (Firestore Rules):** `tomascurado7@gmail.com` (com `email_verified == true`) ou UID registado em `/admins/{uid}`.
- **Cargos de Equipa (`TeamMember.role` em `src/types/index.ts`):**
  - `Chef Executivo` (ex.: Chef Rafael — Proprietário / Plano Pro)
  - `Gerente` / `Gestor de Compras`
  - `Sub-Chef`
  - `Cozinheiro`
  - `Barista`
- **Permissões Granulares Definidas por Módulo:** `stock`, `receptions`, `waste`, `reports` com flags `{ view, edit, approve }`.
- **Roles no Firestore (`members/{memberId}`):** `'owner' | 'chef' | 'manager' | 'staff'`.

### 2.2 Fluxos de Autenticação Atuais (`src/components/auth/LoginScreen.tsx` + `src/context/AppContext.tsx`)
1. **Estado Inicial de Sessão (`AppContext.tsx`):**
   - `isAuthenticated` é inicializado com `localStorage.getItem('estokio_logged_in') !== 'false'`. Na prática, uma sessão nova (sem chave no `localStorage`) entra **autenticada por omissão**.
   - Se `localStorage.estokio_logged_in === 'false'` ou após `logout()`, é renderizado `LoginScreen`.
2. **Login por Email/Password (`login(email, password)`):**
   - Inputs pré-preenchidos em `LoginScreen.tsx` (`tomascurado7@gmail.com` / `••••••••••••`).
   - O método `login()` não valida credenciais contra Firebase Auth nem backend; define imediatamente `isAuthenticated = true` e grava `estokio_logged_in = 'true'`.
   - Botão `"Acesso Demo (Chef Rafael)"` invoca `login('chef@restaurante.mz', 'demo')`.
   - Botão `"Esqueceu a palavra-passe?"` dispara `window.alert(...)`.
3. **Login com Google (`loginWithGoogle()`):**
   - Invoca `signInWithPopup(auth, GoogleAuthProvider)` e chama `ensureRestaurantSetup(DEFAULT_RESTAURANT_ID, uid)`.
   - Em caso de erro/cancelamento do popup (`catch`), efetua **fallback silencioso** autenticando o utilizador na mesma (`setIsAuthenticated(true)`).
4. **Google Workspace OAuth (`signInWithWorkspace()` em `src/services/googleWorkspace.ts`):**
   - Solicita 32 escopos (`contacts`, `directory.readonly`, `user.*.read`, `documents`, `drive`, `calendar.*`).
   - Guarda `accessToken` apenas em memória (`cachedAccessToken`, nunca em `localStorage`/`sessionStorage`).
   - Sincroniza utilizador via `POST /api/auth/sync` enviando Firebase ID Token (`Bearer`).

---

## 3. Inventário Completo de Módulos & Regras de Negócio

### 3.1 Navegação Global (`src/App.tsx`)
- **Mobile (`mobileScreen`):** `home`, `stock`, `product_detail`, `count_stock`, `reception`, `waste`, `tasks`, `reports`, `more`, `login`.
- **Desktop/Tablet (`desktopView`):** `dashboard`, `inventory`, `receptions`, `waste`, `tasks`, `reports`, `suppliers`, `settings`, `ledger`, `login`.
- **Atalhos Globais Desktop:** `Ctrl+K` ou `/` abre a Command Palette (`CommandPaletteModal`); `/` na tabela de Inventário foca a pesquisa; `Esc` limpa seleção ou fecha painéis laterais.

### 3.2 Dashboard / Início (`DesktopDashboard` / `MobileHome`)
- Exibe KPIs principais: Valor Total em Stock (`totalStockValue`), Itens Críticos (`criticalProductsCount`), Taxa de Desperdício Hoje (`wastePercentageToday`), Entregas Pendentes (`pendingDeliveriesCount`).
- **Atenção para QA (fórmulas em `AppContext.tsx`):**
  - `totalStockValue` = soma de `(currentStock * pricePerUnit)` + offset fixo `104250`.
  - `criticalProductsCount` = contagem de produtos com `status === 'critico'` + offset fixo `7`.
  - `wastePercentageToday` = constante fixa `2.6`.

### 3.3 Inventário & Contagem Física (`DesktopInventory`, `MobileStock`, `MobileCountStock`, `MobileProductDetail`)
- **Áreas Operacionais:** `Cozinha`, `Bar`, `Armazém`.
- **Estados de Stock:**
  - `critico`: `currentStock <= minStock * 0.6` (nota: em `registerWaste`, `addProduct` e `confirmDelivery` o threshold usado é `0.5`, criando divergência entre funções).
  - `atencao`: `currentStock <= minStock`.
  - `normal`: `currentStock > minStock`.
- **Operações:**
  - Criar produto (`addProduct`), editar (`editProduct`), remover (`deleteProduct` — remove localmente e do `localStorage`, mas **não apaga o documento no Firestore**).
  - Gerar imagem de produto via `/api/generate-product-image` (1K, 2K, 4K).
  - Ajuste rápido `+/-` (`adjustProductStock`) com fila de escrita serializada (`queueProductWrite`) e transações Firestore com até 3 retries.
  - **Contagem Física / Auditoria (`MobileCountStock`):** rascunho persistido em `estokio_count_stock_draft`, suporta contagem cega/regular, cálculo de discrepância (`excesso`, `falta`, `conforme`), gravação de registo em `performStockCountInFirestore` e exportação CSV.

### 3.4 Receções & OCR de Faturas (`DesktopReceptions`, `MobileReception`)
- **Estados de Entrega (`Delivery.status`):** `agendada`, `em_conferencia`, `com_discrepancia`, `concluida`.
- **Fluxo de Conferência:**
  - Checklist por item (`expected` vs `received`), registo de temperatura, validade do lote, foto e tipo de discrepância (`Falta`, `Excesso`, `Produto danificado`, `Fora da validade`, `Temperatura incorreta`, `Produto errado`).
  - Rascunho persistido em `estokio_reception_draft_${selectedDeliveryId}`.
  - OCR de guia/fatura via `POST /api/analyze-receipt` (imagem base64).
  - Confirmação (`confirmDelivery`): marca entrega como `concluida`, incrementa `currentStock` dos itens e grava entradas de tipo `rececao` em `movements`.
  - **Nota para QA:** O matching de produto em `performDeliveryConfirmationInFirestore` usa `p.name.toLowerCase().includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(p.name.toLowerCase())`, podendo associar o produto errado em nomes parciais.
  - Exportação CSV e partilha por WhatsApp (`https://wa.me/?text=...`).

### 3.5 Compras & Fornecedores (`DesktopPurchases`, `SuppliersSubScreen`)
- Sugestões automáticas de reposição para itens críticos/em atenção.
- Criação de Ordens de Compra (`PurchaseOrder`), atualização de estado, partilha via clipboard/WhatsApp.
- Modais integrados de **Google Contacts** (`GoogleContactsModal`) e **Google Calendar** (`GoogleCalendarModal`).
- Diretório relacional em Cloud SQL (`GET /api/cloudsql/suppliers`).

### 3.6 Transferências Internas & Livro-Razão (`TransfersSubScreen`, `DesktopLedgerView`)
- Transferência entre `Cozinha`, `Bar` e `Armazém` (`performStockTransferInFirestore`):
  - Valida `fromArea !== toArea`, `quantity > 0`, e `fromEntry.quantity >= quantity`.
  - Atualiza `areaDistribution` em transação atómica e cria registo imutável em `movements`.
- **Livro-Razão (`ledger`):** lista transações em tempo real da coleção `movements` (`rececao`, `desperdicio`, `transferencia`, `ajuste`, `consumo`). Em `firestore.rules`, `movements` bloqueia `update` e `delete`.

### 3.7 Tarefas de Turno (`DesktopTasks`, `MobileTasks`)
- Vistas Kanban (3 colunas) e Lista, filtros por urgência (`Alta`, `Média`, `Baixa`) e responsável.
- Ciclo de estado: `pendente` → `em_curso` → `concluida` (dispara confettis quando todas as tarefas ficam concluídas).
- Reatribuição (`reassignTask`) e criação (`createTask`).
- Sugestão operacional via `/api/jarvis/task-suggestion`.

### 3.8 Desperdício & Quebras (`DesktopWaste`, `MobileWaste`, `WasteManagementSubScreen`)
- **Motivos (`WasteReason`):** `Expirado`, `Danificado`, `Queima na confeção`, `Contaminação`, `Erro de preparo`, `Devolução`, `Outro` (exige texto descritivo quando selecionado).
- **Unidades & Conversão:** Suporta `kg`, `un`, `g` (conversão de gramas para kg no cálculo de custo/dedução).
- **Regra de Auditoria Obrigatória:** Quebras com custo elevado ou quantidade significativa ativam `requiresAudit: true` e podem anexar `evidencePhoto` (base64) + `note`.
- **Rascunho Automático:** Guardado em `localStorage` (`estokio_waste_draft`) e limpo ao submeter.
- **Dedução e Undo (8 segundos):**
  - Ao registar quebra (`registerWaste`), deduz `currentStock`, regista em `waste` e `movements` (via fila offline/Firestore).
  - **Atenção para QA:**
    1. `performWasteRegistrationInFirestore` deduz sempre de `areaDistribution` onde `a.area === 'Cozinha'`, ignorando `wasteRecord.location` se for `Bar` ou `Armazém`.
    2. `revertWaste` (botão Undo 8s) reverte `wasteRecords`, `products` e `stockLedger` apenas no estado local/`localStorage`; não anula ou cria estorno no Firestore (e `waste`/`movements` são imutáveis nas regras).
- **Exportação & Meta:** Exportação CSV com BOM UTF-8; ajuste da meta de tolerância (`wasteToleranceTarget`, padrão `3.0%`).

### 3.9 Relatórios & Análises (`DesktopReports`, `MobileReports`)
- **Filtros:** Período (`7`, `30`, `90` dias), Localização (`Todos`, `Cozinha`, `Bar`, `Armazém`), Categoria, Fornecedor.
- **Gráficos (Recharts):** Evolução histórica do stock, distribuição de custos por categoria, consumo vs. receção, tendência de desperdício vs. meta, Top 5 produtos e conformidade de fornecedores.
- **Insight JARVIS:** Carregado via `POST /api/jarvis/report-insight` e cacheado em `sessionStorage` (`estokio_insight_${period}_${topCat}_${topProd}`).
- **Exportações e Partilhas:**
  - **PDF Vetorial + Captura Visual** (`jsPDF` + `html2canvas`).
  - **CSV Completo** (BOM UTF-8).
  - **Google Docs** (`GoogleDocsModal` -> `docs.googleapis.com` + `POST /api/cloudsql/documents`).
  - **Google Calendar / Agendamento Semanal** (`estokio_scheduled_report` em `localStorage` + `GoogleCalendarModal`).
  - **WhatsApp** (`https://wa.me/...`).

### 3.10 Copiloto JARVIS IA (`DesktopJarvisDrawer`, `JarvisModal`, `JarvisSettingsSubScreen`)
- Chat com histórico e contexto de inventário (`POST /api/jarvis/chat`), modo `thinking` opcional (`gemini-4-argon` / fallback `gemini-3.8-flash` / `gemini-3.1-flash-lite`), cartões contextuais e ações sugeridas (`view_product`, `create_order`, `create_task`, `start_count`).
- Síntese de voz (`speakText` -> `POST /api/tts`, fallback `window.speechSynthesis`).
- Previsão de compras (`POST /api/jarvis/forecast`) usando `jarvisExpiryDays` e `jarvisBufferMargin`.

### 3.11 Configurações & Equipa (`DesktopSettings`, `MobileMore`, `src/components/mobile/more/*`)
- Hub de preferências em Desktop (sidebar interna com 10 abas) e Mobile (sub-ecrãs em gaveta/ecrã completo):
  - Preferências Gerais, Equipa & Permissões (`TeamSubScreen`), JARVIS IA & Alertas, Integrações (`IntegrationsSubScreen`: POS Central, WhatsApp, Email Contabilidade), Fornecedores, Transferências, Auditorias, Gestão de Desperdício, Moeda & Unidades (`MT`, `USD`, `EUR`, `ZAR`; `metric`/`imperial`), Suporte (link WhatsApp).
  - Edição de Perfil (`EditProfileSheet`), Plano (`ManagePlanSheet`) e Logout (`LogoutConfirmDialog`).

---

## 4. Catálogo Completo de Endpoints API (`/api/*`)

| Método | Endpoint | Auth (`requireAuth`) | Payload / Request Body | Resposta / Comportamento | Observações de QA & Segurança |
|---|---|---|---|---|---|
| `POST` | `/api/jarvis/chat` | **NÃO** | `{ messages[], thinking?, inventoryContext? }` | `{ text, card?, suggestedActions[] }` | Injeta `inventoryContext` e `messages` direto no prompt Gemini; sem rate limit. |
| `POST` | `/api/analyze-receipt` | **NÃO** | `{ imageBase64, mimeType? }` | JSON estruturado da fatura ou fallback local | Aceita até 25MB JSON; não valida magic bytes / tamanho real da imagem. |
| `POST` | `/api/generate-product-image` | **NÃO** | `{ prompt, size?, aspectRatio? }` | `{ imageUrl }` (base64 ou URL Unsplash) | Sem auth/rate limit; permite custo/consumo de quota de geração de imagem. |
| `POST` | `/api/tts` | **NÃO** | `{ text, voiceName? }` | `{ audioBase64 }` ou `{ audioBase64: null }` | Sem auth/rate limit; sem limite de caracteres em `text`. |
| `POST` | `/api/jarvis/forecast` | **NÃO** | `{ products[], expiryDays?, bufferMargin? }` | `{ recommendations[], totalEstimatedCost, summary }` | Sem validação de tipos (`expiryDays`/`bufferMargin`). |
| `POST` | `/api/jarvis/report-insight` | **NÃO** | `{ timeframe?, topCategory?, topProduct?, wastePercentage? }` | `{ insight, suggestedTask, category, product, source }` | Interpolação direta no prompt (`topCategory`, `topProduct`, `timeframe`). |
| `POST` | `/api/jarvis/task-suggestion` | **NÃO** | `{ shift?, pendingCount?, criticalItem?, deliverySupplier? }` | `{ message, suggestedAction, suggestedAssignee, taskId, source }` | Interpolação direta no prompt. |
| `POST` | `/api/auth/sync` | **SIM** (Firebase Bearer) | `{ email?, name? }` | `{ success: true, user }` | Upsert na tabela `users` por `uid` do token. |
| `GET` | `/api/cloudsql/contacts` | **SIM** | Header `Authorization: Bearer <token>` | Array de `contacts` do `uid` | Isolado por `eq(contacts.userId, uid)`. |
| `POST` | `/api/cloudsql/contacts` | **SIM** | `{ name, email?, phone?, organization?, jobTitle?, photoUrl?, googleContactId?, notes? }` | Registo criado em `contacts` | **Bug cliente:** `GoogleContactsModal.tsx` não envia header `Authorization` (recebe 401). Sem validação Zod (`name` null/vazio gera erro 500 DB). |
| `GET` | `/api/cloudsql/documents` | **SIM** | Header `Authorization: Bearer <token>` | Array de `documents` do `uid` | **Bug cliente:** `GoogleDocsModal.tsx` não envia header `Authorization` (recebe 401). |
| `POST` | `/api/cloudsql/documents` | **SIM** | `{ googleDocId, title, type?, url?, contentSnippet? }` | Registo criado em `documents` | `googleWorkspace.ts` envia Bearer token; sem validação de URL (`javascript:` etc.). |
| `GET` | `/api/cloudsql/calendar-events` | **SIM** | Header `Authorization: Bearer <token>` | Array de `calendarEvents` do `uid` | Isolado por `uid`. |
| `POST` | `/api/cloudsql/calendar-events` | **SIM** | `{ googleEventId, title, description?, location?, eventType?, startTime, endTime, htmlLink? }` | Registo criado em `calendarEvents` | Sem validação de formato ISO para `startTime`/`endTime` nem validação de `htmlLink`. |
| `GET` | `/api/cloudsql/suppliers` | **NÃO** | Nenhum | Array completo da tabela `suppliers` | **Falha Auth:** único endpoint `/api/cloudsql/*` sem `requireAuth`. |

---

## 5. Modelo de Dados, Persistência & Regras de Segurança

### 5.1 Firestore (`firestore.rules` + `src/firebase/firestoreService.ts`)
- **Coleções Raiz:** `test/connection`, `users/{userId}`, `admins/{uid}`, `restaurants/{restaurantId}`, `products/{productId}`, `movements/{movementId}`, `tasks/{taskId}`, `deliveries/{deliveryId}`, `waste/{wasteId}`.
- **Subcoleções sob `/restaurants/{restaurantId}`:** `members`, `products`, `movements`, `tasks`, `deliveries`, `waste`.
- **Regras Críticas Observadas (`firestore.rules`):**
  - Catch-all inicial `allow read, write: if false;`.
  - **Falha Crítica em `isRestaurantMember(restaurantId)` (linha 45–46):**
    `return !isSignedIn() || isAdmin() || ...`
    A expressão `!isSignedIn()` devolve **`true` para utilizadores não autenticados**!
  - **Exposição de Leitura Pública (`allow read: if true;`):** Presente em `restaurants`, `members`, `products`, `movements`, `tasks`, `deliveries` e `waste` (tanto na raiz como nas subcoleções).
  - **Imutabilidade:** `movements` e `waste` definem `allow update, delete: if false;`.
  - **`users/{userId}`:** É a única coleção protegida por `isSignedIn()` / `isVerifiedUser()` + `request.auth.uid == userId`.

### 5.2 Cloud SQL PostgreSQL (`src/db/schema.ts`)
- Tabelas: `users` (`uid` unique, `email`, `name`), `contacts` (`userId`, `name`, `email`, `phone`, `organization`, `jobTitle`, `photoUrl`, `googleContactId`, `notes`), `documents` (`userId`, `googleDocId`, `title`, `type`, `url`, `contentSnippet`), `suppliers` (`name`, `contactPerson`, `email`, `phone`, `category`, `address`), `calendar_events` (`userId`, `googleEventId`, `title`, `description`, `location`, `eventType`, `startTime`, `endTime`, `htmlLink`).

### 5.3 Armazenamento Local no Browser (`localStorage` / `sessionStorage`)
- **Chaves `localStorage`:**
  - `estokio_logged_in`, `estokio_dark_mode`
  - `estokio_products`, `estokio_tasks`, `estokio_deliveries`, `estokio_waste`
  - `estokio_suppliers`, `estokio_profile`, `estokio_settings`
  - `estokio_offline_queue`, `estokio_last_sync_time`
  - `estokio_waste_draft`, `estokio_count_stock_draft`, `estokio_reception_draft_<id>`, `estokio_scheduled_report`
- **Chave `sessionStorage`:** `estokio_insight_<period>_<topCat>_<topProd>`.

---

## 6. Matriz de Casos de Teste Funcionais & Edge Cases (QA / E2E)

### 6.1 Fluxos Críticos E2E
1. **Autenticação & Logout:** Fazer logout (`estokio_logged_in = 'false'`), verificar redirecionamento para `LoginScreen`, testar submissão vazia vs. login demo vs. Google Sign-In, verificar persistência após refresh.
2. **Inventário & Contagem Cega:** Adicionar produto -> editar preço/mínimo -> executar contagem física em `MobileCountStock` -> validar criação de entrada `ajuste` no Livro-Razão (`ledger`) e atualização de status (`normal`/`atencao`/`critico`).
3. **Transferência Interna:** Transferir quantidade `<= stock área` de `Armazém` para `Cozinha` -> validar soma total inalterada e registo em `movements`. Tentar transferir quantidade `> stock disponível` ou `fromArea === toArea` -> deve bloquear.
4. **Receção + OCR + Confirmação:** Selecionar entrega `em_conferencia` -> testar OCR com imagem válida e payload inválido -> marcar itens com discrepância -> confirmar entrega -> validar aumento do stock e registo `rececao`.
5. **Desperdício & Quebras:**
   - Registar quebra com quantidade `0`, negativa, não numérica ou superior ao stock atual.
   - Selecionar motivo `Outro` sem preencher `otherReasonText` -> validar bloqueio.
   - Submeter quebra acima do limiar de auditoria -> verificar flag `requiresAudit`.
   - Clicar no banner **Undo (8s)** após registar quebra -> verificar se stock, histórico local e Firestore ficam consistentes (atualmente espera-se detectar dessincronização com Firestore).
6. **Relatórios & Exportações:** Alterar período (`7`/`30`/`90`) e filtros (`Cozinha`/`Bar`/`Armazém`) -> validar atualização de KPIs e gráficos -> exportar PDF, CSV, Google Docs e agendar relatório semanal.
7. **Modo Offline (`useOfflineSync`):** Desligar rede no browser (`offline`), registar quebra e transferência -> verificar enfileiramento em `estokio_offline_queue` -> religar rede (`online`) -> verificar processamento automático sem duplicação.

### 6.2 Edge Cases & Bugs Conhecidos a Verificar por Regressão
- **B1 (Auth Default Bypass):** Abrir app em aba anónima limpa sem `localStorage` -> verificar que `AppContext` entra autenticado sem login.
- **B2 (401 Silencioso Cloud SQL):** Abrir `GoogleDocsModal` e `GoogleContactsModal` autenticado no Firebase -> verificar requisições `GET /api/cloudsql/documents` e `POST /api/cloudsql/contacts` sem header `Authorization` falhando com HTTP `401`.
- **B3 (Offsets Fixos de KPI):** Limpar ou zerar stock de todos os produtos -> `totalStockValue` continua a mostrar `104.250 MT` e `criticalProductsCount` mostra `+ 7` (`AppContext.tsx:424-428`).
- **B4 (Dedução de Área Errada no Desperdício):** Registar quebra para produto localizado no `Bar` ou `Armazém` -> verificar que `performWasteRegistrationInFirestore` deduz erradamente da área `Cozinha`.
- **B5 (Matching Ambíguo em Receções):** Criar produtos `"Tomate"` e `"Polpa de Tomate"` e confirmar receção com item `"Tomate"` -> verificar risco de atualizar o produto errado via `.includes()`.
- **B6 (Delete Apenas Local):** Apagar produto via `deleteProduct` -> recarregar página -> produto reaparece porque não foi removido do Firestore.
- **B7 (Threshold Inconsistente):** Comparar cálculo de status `critico` entre `updateProductStock` (`0.6 * minStock`) e `registerWaste`/`addProduct`/`confirmDelivery` (`0.5 * minStock`).
- **B8 (Responsividade & Overflow):** Testar viewports `320×568` (mobile pequeno), `375×812`, `768×1024` (tablet portrait), `1024×768` (tablet landscape/desktop) e `1440×900` em **Login**, **Relatórios**, **Configurações** e **Desperdício & Quebras** verificando ausência de scroll horizontal (`scrollWidth <= innerWidth`), cortes em tabelas/gráficos e sobreposição da `MobileNavBar`.
- **B9 (`window.alert` em iframe):** Clicar em `"Esqueceu a palavra-passe?"` na `LoginScreen` -> usa `window.alert()`, que pode ser bloqueado em contexto iframe sandboxed.

---

## 7. Checklist de Segurança & Superfícies de Ataque (Pentest Automatizado / OWASP)

A ferramenta automatizada de segurança deve executar testes direcionados às seguintes superfícies reais identificadas na arquitetura:

### S1 — Quebra de Controlo de Acesso & Multi-Tenancy (`A01: Broken Access Control`)
1. **Firestore Unauthenticated Read/Write (`firestore.rules`):**
   - Testar chamadas REST/SDK diretas ao Firestore **sem token de autenticação** (`request.auth == null`):
     - `GET` em `/products`, `/deliveries`, `/waste`, `/movements`, `/tasks`, `/restaurants/rest-central/members`.
     - `CREATE`/`UPDATE`/`DELETE` em `/products/{id}`, `/tasks/{id}`, `/deliveries/{id}` e `CREATE` em `/waste/{id}`, `/movements/{id}` explorando `isRestaurantMember()` retornar `true` quando `!isSignedIn()`.
   - Testar manipulação de `restaurantId` em documentos para acesso cross-tenant.
2. **Endpoints Backend Sem Autenticação (`server.ts`):**
   - Invocar sem header `Authorization`:
     - `GET /api/cloudsql/suppliers` (expõe diretório de fornecedores sem auth).
     - `POST /api/jarvis/chat`, `POST /api/jarvis/forecast`, `POST /api/jarvis/report-insight`, `POST /api/jarvis/task-suggestion`, `POST /api/analyze-receipt`, `POST /api/generate-product-image`, `POST /api/tts`.
3. **Autenticação Simulada no Frontend (`A07: Identification and Authentication Failures`):**
   - Alterar `localStorage.estokio_logged_in = 'true'` ou submeter qualquer email/password aleatório em `LoginScreen` -> verificar acesso completo à Control Room.
   - Simular erro/fecho de popup no `loginWithGoogle()` -> verificar se o `catch` concede sessão autenticada indevidamente.

### S2 — Injeção & Sanitização (`A03: Injection` / LLM01 Prompt Injection)
1. **Prompt Injection nos Endpoints Gemini (`/api/jarvis/*`):**
   - Enviar instruções adversariais nos campos `messages[].content`, `inventoryContext`, `topCategory`, `topProduct`, `criticalItem`, `deliverySupplier`, `products[]`.
   - Avaliar risco de XSS/Markdown Injection na renderização da resposta do JARVIS ou na criação automática de tarefas sugeridas.
2. **CSV Formula Injection (CWE-1236):**
   - Criar produto, nota de quebra, nome de fornecedor ou tarefa começando por `=`, `+`, `-`, `@`, `\t`, `\r` (ex.: `=CMD|' /C calc'!A0`).
   - Exportar CSV em **Relatórios**, **Stock**, **Contagem**, **Receções** e **Desperdício** e verificar se os campos são neutralizados/escapados.
3. **Open Redirect / URL Injection em `wa.me` e Cloud SQL:**
   - Testar injeção de quebras de linha, caracteres especiais ou esquemas inválidos em `sup.whatsapp`, `whatsAppPhone`, `url` (`/api/cloudsql/documents`) e `htmlLink` (`/api/cloudsql/calendar-events`).

### S3 — Validação de Input, DoS & Exaustão de Recursos (`A04` / `A05`)
1. **Payload Limit & Memory DoS (`express.json({ limit: '25mb' })`):**
   - Enviar payloads de ~24MB repetidamente para `/api/analyze-receipt` e `/api/jarvis/chat` sem autenticação e sem rate limiting.
   - Enviar `imageBase64` malformado, MIME types arbitrários (`text/html`, `image/svg+xml`) ou strings não-base64 para `/api/analyze-receipt`.
2. **Ausência de Schema Validation em Cloud SQL (`POST /api/cloudsql/*`):**
   - Enviar strings vazias, tipos errados ou campos obrigatórios omissos (`name`, `title`, `googleDocId`, `googleEventId`, `startTime`, `endTime`) e verificar retorno `500 Internal Server Error` com vazamento potencial de `error.message` do PostgreSQL/Drizzle na resposta JSON (`res.status(500).json({ error: error.message })`).
3. **Rate Limiting & Custo de API (Gemini API):**
   - Disparar rajadas concorrentes para `/api/generate-product-image` e `/api/tts` para validar ausência de throttling por IP/utilizador e comportamento do circuit breaker de 15 minutos (`globalQuotaCooldownUntil`).

### S4 — Confiança Excessiva no Lado do Cliente (`A08: Software and Data Integrity Failures`)
1. **Tampering de `localStorage`:**
   - Modificar `estokio_profile` (`role`, `plan`), `estokio_settings`, `estokio_products` (`pricePerUnit: 0` ou negativo), `estokio_offline_queue` (injetando transações forjadas que serão enviadas ao Firestore no próximo evento `online`).
   - Enviar JSON corrompido em qualquer chave `estokio_*` para testar resiliência contra crash (White Screen of Death).
2. **Exposição de PII / Dados Semente:**
   - Verificar dados de equipa, telefones, emails (`tomascurado7@gmail.com` hardcoded em `LoginScreen.tsx`, `DesktopReports.tsx` e `firestore.rules`) e dados de fornecedores expostos no bundle frontend ou em respostas não autenticadas.

### S5 — Google Workspace OAuth & Gestão de Tokens
1. Verificar que `cachedAccessToken` permanece estritamente em memória (não gravado em `localStorage`, `sessionStorage` ou cookies).
2. Verificar comportamento quando o token OAuth expira durante chamadas às APIs Google (People, Docs, Calendar) e confirmar que existem diálogos de confirmação explícitos antes de criar/eliminar registos no Google Workspace.

---

## 8. Critérios de Aceitação para Aprovação da Ferramenta de Testes
- **Crítico / Bloqueador (P0):** Qualquer leitura/escrita não autenticada em Firestore (`firestore.rules`), endpoints `/api/*` sensíveis sem auth/rate-limit, bypass de login no cliente e exposição de stack/erros SQL.
- **Alto (P1):** Dessincronização entre estado local e Firestore (`revertWaste`, `deleteProduct`, dedução de área fixa em `Cozinha`), erros `401` em modais Cloud SQL (`GoogleDocsModal`/`GoogleContactsModal`), CSV Injection e falha de validação de inputs numéricos (`<= 0`, `NaN`, `> stock`).
- **Médio (P2):** Inconsistências de KPIs hardcoded, thresholds divergentes (`0.5` vs `0.6`), uso de `window.alert`, e quebras de layout/overflow entre `320px`, `768px` e `1440px`.
