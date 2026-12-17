# Taj Educational Platform — Frontend Web App (`frontend/`)

Arabic-first (RTL) **Next.js 15.3** (App Router) and **React 19.3** web application for **منصة تاج التعليمية**, serving students, parents, and teachers at [`https://www.taj-edu.online`](https://www.taj-edu.online).

## Key Architecture & Build Facts

- **Production App Router Build:** **`28` App Router routes** (`25` static + `3` dynamic, generating **`29` static pages**) with **`104 kB` shared First Load JS**.
- **Typography & Brand Identity:** Arabic RTL layout (`Cairo` + `IBM Plex Mono` via `next/font/google`) and a single canonical vector brand mark (`src/components/BrandLogo.tsx`).
- **Live Virtual Classroom:** Browser-to-cloud **Agora RTC/RTM** (`agora-rtc-sdk-ng`, `agora-rtm-sdk`) + **Netless Interactive Whiteboard** (`white-web-sdk` with React 19 legacy shim `src/lib/react19-legacy-compat.ts`), dynamically code-split (`ssr: false`) and paired with a memoized, WCAG-accessible `ClassroomControlDock`.
- **Technical SEO & Security:** Edge Middleware (`src/middleware.ts`), safe AST Markdown rendering in `TajSupportChatWidget`, fail-closed `/api/revalidate`, and dynamic `sitemap.ts`, `robots.ts`, and `manifest.ts`.

## Development & Verification Commands (Docker)

Run all `npm` and `npx` commands inside the `nextjs` container from the repository root:

```bash
# TypeScript strict type-checking
docker compose exec -T nextjs npx tsc --noEmit

# ESLint verification
docker compose exec -T nextjs npm run lint

# Jest + React Testing Library suite (111 tests across 20 test suites)
docker compose exec -T -e CI=true nextjs npm test -- --watchAll=false

# Production build verification (restart dev container afterwards)
docker compose exec -T -e NODE_ENV=production nextjs npm run build \
  && docker compose restart nextjs
```

## Documentation & Contact

- **[Root Monorepo README](../README.md)**
- **[Full Technical Guide & Architecture Reference](../docs/TECHNICAL_GUIDE.md)**
- **Author:** Eng. Ammar Al-Najjar — [Portfolio](https://ammar1993.vercel.app) · [LinkedIn](https://www.linkedin.com/in/ammar1993/) · [GitHub](https://github.com/Ammar-1993) · [ammaralnggar@gmail.com](mailto:ammaralnggar@gmail.com)
