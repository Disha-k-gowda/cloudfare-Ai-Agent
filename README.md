# Research Agent (Cloudflare)

A from-scratch AI-powered app with all required components:

- LLM: Llama 3.3 on Workers AI
- Workflow/coordination: Cloudflare Agents SDK + Durable Objects
- User input: React chat UI (realtime WebSocket)
- Memory/state: Durable Objects SQLite + synced agent state

## Project layout

- `src/index.ts` — Cloudflare Worker + `ResearchAgent`
- `wrangler.jsonc` — Worker/Durable Object/AI bindings
- `client/src/App.tsx` — React chat UI
- `client/src/main.tsx` — React entry
- `client/src/index.css` — UI styling

## Run locally

From the project root:

```bash
npm install
npm --prefix client install
npm run dev
```

This starts both services:

- Worker: `http://localhost:8787`
- Frontend: usually `http://localhost:5173` (or next available port)

If `5173` is busy, Vite prints the alternate URL (for example `5174`).

## Notes

- Opening `http://localhost:8787` only checks Worker health.
- Use the frontend URL to interact with chat.
- Agent route is under `/agents/research-agent/:sessionId`.
