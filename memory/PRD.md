# PRD — Sapiens App 1 (aluno) · integração Firestore

## Original Problem Statement
Integrar o App 1 (participante) com Firebase Firestore como fonte única e viva de questões
do ENEM, mantendo funcionalidades existentes: página do participante, provas anteriores,
correção de gabarito por foto, dashboard individual, feed infinito. Regras de acesso e
estrutura de eventos (append-only por aluno) devem seguir o contrato definido.

## User Personas
- **Aluno / participante** — se autentica, resolve provas, envia gabarito, acompanha painel.
- **App 2 (gerador/anotador)** — externo; popula a coleção `items`. App 1 lê apenas.
- **App 3 (professor)** — externo/futuro; nunca acessa `response_events` pelo client.

## Architecture
- Frontend: React 19 + Firebase Web SDK 12 + shadcn/ui + Tailwind.
- Backend: FastAPI + MongoDB (auth JWT próprio — nenhuma questão é armazenada no Mongo).
- Firestore:
  - `items/{item_id}` — schema 1.2 (banco de questões, mantido pelo App 2). Read-only no App 1.
  - `students/{student_id}/response_events/{event_id}` — append-only por aluno.
- Storage: URLs de recursos visuais lidos direto do Firebase Storage por referência.
- Regras (`firestore.rules`): items read-only para todos; events append-only + validação de owner e schema.
- Índices compostos (`firestore.indexes.json`): fonte.ano+numero, prova_id+numero,
  banca+ano+caderno+disciplina+numero, disciplina+tema+dificuldade, disciplina+dificuldade,
  response_events(student_id+timestamp), response_events(collection_group item_id+timestamp).

## Core Requirements (static)
- Firestore = única fonte de questões. Nada de MongoDB para itens.
- `onSnapshot` só em escopos pequenos (prova específica), nunca sobre `items` inteira.
- Feed infinito = paginação com `getDocs` + startAfter (cache SDK), sem listener global.
- Eventos: append-only; jamais duplicam enunciado/gabarito/alternativas.
- Regras enforçam: aluno só cria em sua subcoleção, sem update/delete pelo client.

## Implemented (2026-07-21)
- Auth JWT (register/login/me) em MongoDB (`/api/auth/*`).
- Landing, Login/Register, AppLayout com navegação (Painel/Provas/Correção/Feed).
- `pages/Dashboard.jsx` — stats do aluno (respondidas, acerto, ofensiva, tempo médio) computados dos próprios `response_events`.
- `pages/Provas.jsx` — índice agrupado (banca+ano+caderno+disciplina) via `fetchProvasIndex`.
- `pages/ProvaDetail.jsx` — `subscribeProvaItems(provaId)` (onSnapshot escopado), responder + gravar event.
- `pages/Correcao.jsx` — upload de foto + grade clicável de gabarito; grava 1 event por questão marcada; NUNCA exibe enunciado nesta tela.
- `pages/Feed.jsx` — paginação com IntersectionObserver + cursor + dedupe local.
- `lib/firestore.js` — camada única de acesso; extensível para futuros campos (`feedback`).
- `firestore.rules` + `firestore.indexes.json` + `scripts/seed_firestore.mjs`.

## Deferred / Backlog
- **P0** — Deploy do `firestore.rules` no projeto `sapiens-dataset`. Sem isso, o client é bloqueado por permissão. (o usuário decidiu deploy manual posterior).
- **P1** — Populate real da coleção `items` pelo App 2 (script de seed disponível como fallback dev).
- **P1** — Endpoint backend `/api/observability/*` para futuro App 3 (Admin SDK, credenciais próprias).
- **P2** — Bloco `feedback` opcional em `response_events` (visualizou_explicacao, tempo, tentou_novamente) — schema já é aberto/extensível.
- **P2** — Página de perfil / edição de nome e senha.
- **P2** — Storage: exibir recursos visuais via signed URL do Firebase Storage.
- **P2** — Reset de senha + verificação de email.

## Next Tasks
1. **Aplicar `firestore.rules`** no console (Firebase → Firestore → Regras → colar arquivo).
2. **Publicar `firestore.indexes.json`** (Firebase CLI: `firebase deploy --only firestore:indexes`).
3. Rodar `node scripts/seed_firestore.mjs` a partir de `/app` (dev) — apenas após rules permitirem write, ou popular manualmente pelo Console.
4. Validar E2E: login → provas → abrir prova → responder → dashboard atualiza.
