<div align="center">
  <a href="https://www.taj-edu.online/" target="_blank" title="Taj Educational Platform">
    <img src="frontend/public/icon.svg" alt="Taj Platform Logo" width="88" height="88" />
  </a>

  <h1>Taj Educational Platform (منصة تاج التعليمية)</h1>

  <p>
    <b>Production-Grade, Arabic-First (RTL) E-Learning Marketplace for Live 1-on-1 Tutoring</b>
  </p>

  <p>
    <img src="https://img.shields.io/badge/PHP-8.3-777BB4?style=for-the-badge&logo=php&logoColor=white" alt="PHP 8.3" />
    <img src="https://img.shields.io/badge/Laravel-12-FF2D20?style=for-the-badge&logo=laravel&logoColor=white" alt="Laravel 12" />
    <img src="https://img.shields.io/badge/Next.js-15.3-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15.3" />
    <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19.3" />
    <img src="https://img.shields.io/badge/Filament-v3-EAB308?style=for-the-badge&logo=filament&logoColor=white" alt="Filament v3" />
    <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL 8.0" />
    <img src="https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis 7" />
    <img src="https://img.shields.io/badge/Docker-6_Services-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  </p>
</div>

---

## Overview

**Taj Platform** connects students and parents in the Middle East region with KYC-verified teachers for live, browser-based 1-on-1 lessons. It combines a decoupled **Next.js 15.3** (App Router) storefront and dashboard with a **Laravel 12** REST API, **Filament v3** admin governance panel, **Laravel Reverb** WebSockets, direct-to-cloud **Agora RTC/RTM + Netless Whiteboard** virtual classrooms, and an escrow-backed **Moyasar** wallet ledger.

| Layer | Technologies |
| :--- | :--- |
| **Backend API & Admin** | PHP 8.3, Laravel 12, Laravel Sanctum, Spatie Permission, Filament v3 |
| **Frontend Web App** | Next.js 15.3 (App Router), React 19.3, TypeScript 5, Tailwind, TanStack Query |
| **Data & Real-Time** | MySQL 8.0, Redis 7 (Tagged Cache, Admin Sessions & Queues), Laravel Reverb (WebSockets) |
| **Virtual Classroom** | Agora RTC / RTM (direct browser-to-cloud media), Netless Interactive Whiteboard |
| **Payments, AI & Ops** | Moyasar Payment Gateway, OpenAI `gpt-4o-mini` (Support & Session Summaries), Cloudflare R2, Sentry APM |

---

## 🏗️ System Architecture

The platform operates on a high-performance decoupled monorepo architecture engineered for sub-second page loads, real-time media isolation, and financial integrity:

1. **ISR & Edge-Cached Presentation Layer**: Next.js 15.3 App Router & React 19.3 on Vercel combines **React Server Components (RSC)** with multi-tier **ISR & Edge CDN caching** (`300s–3600s` with on-demand `revalidateTag` / `revalidatePath` invalidation) for instant catalog rendering and dynamic OpenGraph SEO, alongside rich client-side state (TanStack Query) for authenticated interactive workflows.
2. **Direct-to-Cloud Real-Time Media (Zero Server Load)**: The virtual classroom (adaptive HD video, isolated screen sharing, and interactive Netless whiteboard) connects **directly, browser-to-cloud**, via Agora SD-RTN and Netless CDN — keeping the backend API 100% free of heavy media traffic and CPU load.
3. **Async Queue, Classroom Pre-Provisioning & Task Scheduler**: A background Redis queue worker (`ProvisionVirtualClassroom` on the `high` queue) pre-provisions Netless whiteboard rooms/tokens via REST API and locally pre-signs Agora RTC/RTM tokens into Redis ahead of time (with synchronous fallback in `ClassroomController`), ensuring instant cold-join Redis cache hits without blocking on external REST calls, while a dedicated `taj_scheduler` container (`php artisan schedule:work`) runs `classrooms:close-abandoned` every 5 minutes.
4. **ACID Financial Ledger & Synchronous Escrow Economy**: MySQL 8.0 executes overdraft-proof wallet transactions, bookings, configurable escrow releases (`config('taj.commission_rate', 0.20)` — default 80% teacher / 20% platform split), refunds, and payout freezes **synchronously inside atomic transactions** with pessimistic row locks (`lockForUpdate()`) and composite indexing (`idx_bookings_status_date`, `idx_bookings_booked_by_status_date`).
5. **Zero-Egress Cloud Storage & Persistent Isolated KYC Privacy**: Cloudflare R2 Object Storage (via S3-compatible API & `league/flysystem-aws-s3-v3`) stores and streams public user profile avatars directly to browsers through Cloudflare's global edge CDN with zero egress fees. Meanwhile, sensitive teacher KYC credentials (national ID & degrees) never leave the backend server boundary — they reside on an isolated local private disk (`kyc` / `storage/app/private/kyc`) persisted across container deployments via a Named Docker Volume (`taj_storage_data:/var/www/html/storage/app`), protected by attribute serialization masking (`$hidden`), fail-closed ephemeral HMAC-signed URLs, and zero direct web exposure.
6. **Hardened Multi-Stage Debian Runtime & High-Performance Admin Portal**: Production backend containers run on a Multi-Stage **PHP 8.3 FPM Debian** image (`Dockerfile.prod` with cached `npm ci` + native binding verification for `lightningcss`/`oxide`/`rollup`/`esbuild`), tuned `OPcache` (`max_accelerated_files = 20000`, `realpath_cache_size = 4096K`, `JIT` disabled to reclaim `16 MB` on `384M` / `1 vCPU`), bounded FPM workers (`zz-taj-fpm.conf`, `pm.max_children = 6`), shared Nginx security headers (`/etc/nginx/snippets/taj-security-headers.conf`) with fast `404` termination for `/livewire/.*\.map$`, Redis-backed admin sessions (`SESSION_DRIVER=redis` on `DB 0`), and a fully localized FilamentPHP v3 dashboard featuring self-hosted `Cairo Variable WOFF2` fonts, `taj-a11y.js` accessibility sync, zero-CLS widget/profile reservations, and mobile-responsive tables.
7. **Multi-Tier Tagged Invalidation & Cloud Security**: Redis 7 cache tags with automated Eloquent lifecycle hooks (`saved`, `deleted` via `DB::afterCommit`), Moyasar hosted checkout + HMAC-signed webhooks, Google reCAPTCHA v3 bot protection, and full-stack Sentry APM observability with first-party `/monitoring` tunneling.
8. **AI Guidance & Session Intelligence Engine**: OpenAI `gpt-4o-mini` integration with domain knowledge grounding ([`SupportKnowledgeBase`](backend/app/Services/SupportKnowledgeBase.php)), rate-limited SSE REST API (`POST /api/v1/support/chat` with `throttle:15,1`), queued post-lesson summary & quiz generation (`GenerateSessionSummaryJob` on the `low` queue), interactive quiz auto-grading, and dual human support escalation (configurable WhatsApp & Support Ticket `/dashboard/support`).

```mermaid
flowchart TB
    %% ─────────────────────────────────────────────────────────────
    %% 1. USERS & ROLES
    %% ─────────────────────────────────────────────────────────────
    subgraph Actors ["1. Users & Roles (Arabic RTL)"]
        direction LR
        Users(["👥 Students, Parents & Teachers"])
        Admin(["🛡️ Platform Admin"])
    end

    %% ─────────────────────────────────────────────────────────────
    %% 2. FRONTEND & REAL-TIME MEDIA EDGE
    %% ─────────────────────────────────────────────────────────────
    subgraph EdgeTier ["2. Presentation & Direct Media Edge"]
        direction LR
        Frontend["🖥️ Next.js 15.3 Web App (App Router RSC • ISR Edge Cache • React 19.3)"]

        subgraph MediaCloud ["🎥 Direct Browser-to-Cloud Media (Zero Backend Load)"]
            direction TB
            Agora["📹 Agora RTC / RTM (HD Video & Screen Share)"]
            Netless["🎨 Netless Cloud (Collaborative Whiteboard)"]
        end
    end

    %% ─────────────────────────────────────────────────────────────
    %% 3. CORE BACKEND ECOSYSTEM (DOCKER)
    %% ─────────────────────────────────────────────────────────────
    subgraph BackendTier ["3. Taj Docker Backend Ecosystem (taj-net + shared_infra_net)"]
        direction TB
        API["⚙️ Laravel 12 API & Filament v3 (PHP 8.3 FPM Debian + Nginx)"]
        Reverb["⚡ Laravel Reverb (WebSockets Server)"]
        MySQL[("🐬 MySQL 8.0 (ACID Escrow Ledger)")]
        KYCDisk[("🔒 Private KYC Volume (taj_storage_data • app/private/kyc)")]
        Redis[("⚡ Redis 7 (Tagged Cache, Sessions & Queues)")]
        Worker["🔄 Queue Worker (Token Pre-Provisioning & Async Jobs)"]
        Scheduler["⏰ Task Scheduler (taj_scheduler • schedule:work)"]
    end

    %% ─────────────────────────────────────────────────────────────
    %% 4. EXTERNAL CLOUD & AI SERVICES
    %% ─────────────────────────────────────────────────────────────
    subgraph CloudTier ["4. External Cloud, Payments & AI"]
        direction LR
        Moyasar["💳 Moyasar Gateway (Mada, Visa, Apple Pay)"]
        R2["☁️ Cloudflare R2 CDN (Public Avatars • Zero Egress)"]
        OpenAI["🧠 OpenAI gpt-4o-mini (AI Assistant, Summaries & Quizzes)"]
        Security["🛡️ reCAPTCHA v3 & Sentry APM"]
    end

    %% ── 1. USER INGRESS ──
    Users -->|"HTTPS"| Frontend
    Admin -->|"HTTPS Admin Panel"| API

    %% ── 2. DIRECT MEDIA STREAMS (BROWSER-TO-CLOUD) ──
    Frontend <-->|"Direct WebRTC"| Agora
    Frontend <-->|"Direct WebSocket"| Netless

    %% ── 3. FRONTEND TO BACKEND GATEWAY ──
    Frontend -->|"REST API v1 + Sanctum"| API
    Frontend <-->|"Real-Time WebSockets"| Reverb

    %% ── 4. INTERNAL BACKEND & ASYNC WORKFLOWS ──
    API <-->|"Pessimistic Locks & ACID"| MySQL
    API <-->|"Isolated Signed KYC"| KYCDisk
    API <-->|"Tagged Cache & afterCommit Jobs"| Redis
    Redis <-->|"Poll high / default / low Queues"| Worker
    Worker -->|"Broadcast Queued Events"| Reverb
    Worker -->|"Update Session & Summary State"| MySQL
    Worker -->|"Provision Rooms & Tokens"| Netless
    Scheduler -->|"Close Abandoned Classrooms (Every 5m)"| MySQL

    %% ── 5. EXTERNAL CLOUD INTEGRATIONS ──
    Frontend -.->|"Hosted Checkout Redirect"| Moyasar
    API <-->|"Invoices & HMAC Webhooks"| Moyasar
    API -->|"S3 Put Avatars"| R2
    Frontend -.->|"Edge CDN Avatars"| R2
    API -.->|"Bot Check & Telemetry"| Security
    Frontend -.->|"reCAPTCHA & /monitoring Tunnel"| Security
    API -->|"24/7 SSE Support Chat"| OpenAI
    Worker -->|"Session Summaries & Quizzes"| OpenAI

    %% ── VISUAL STYLING ──
    classDef actor fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#f8fafc;
    classDef frontend fill:#022c22,stroke:#10b981,stroke-width:2px,color:#f8fafc;
    classDef media fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#f8fafc;
    classDef gateway fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#f8fafc;
    classDef data fill:#042f2e,stroke:#14b8a6,stroke-width:2px,color:#f8fafc;
    classDef redis fill:#450a0a,stroke:#ef4444,stroke-width:2px,color:#f8fafc;
    classDef worker fill:#1c1917,stroke:#f59e0b,stroke-width:2px,color:#f8fafc;
    classDef cloud fill:#18181b,stroke:#a1a1aa,stroke-width:1.5px,stroke-dasharray: 4 4,color:#f8fafc;
    classDef ai fill:#0c2a4a,stroke:#38bdf8,stroke-width:2px,color:#f8fafc;

    class Users,Admin actor;
    class Frontend frontend;
    class Agora,Netless media;
    class API,Reverb gateway;
    class MySQL,KYCDisk data;
    class Redis redis;
    class Worker,Scheduler worker;
    class Moyasar,R2,Security cloud;
    class OpenAI ai;
```

### 📋 Architecture & Data Flow Key

| Layer / Tier | Primary Technologies | Architectural Role & Implementation Details |
| :--- | :--- | :--- |
| **0. External Actors & Roles** | RBAC (Student, Teacher, Parent, Admin) | Distinct personas partitioned by Spatie RBAC, accessing tailored functional portals and localized Arabic RTL interfaces. |
| **1. Presentation & API Gateway Tier** | Next.js 15.3 App Router (React 19.3) & Laravel 12 API / Filament v3 / Laravel Reverb | `28` App Router routes (`25` static + `3` dynamic, generating `29` static pages with `104 kB` shared First Load JS), React Server Components (RSC), and ISR & Vercel Edge CDN caching (`300s–3600s` + on-demand tag/path revalidation) on the frontend; Multi-Stage **PHP 8.3 FPM Debian** container (`taj_admin_web`) with hardened `node-builder` native-binding checks, tuned `OPcache` (`20,000` files, `JIT` off), bounded FPM pool (`zz-taj-fpm.conf`, `pm.max_children = 6`), shared Nginx security-headers snippet + fast `404` for `/livewire/*.map`, Sanctum Bearer tokens (strictly isolating admin accounts from public API login), and Filament v3 admin governance on the backend, paired with Laravel Reverb WebSockets (`taj_reverb` / port 8080). |
| **2. Async Queue & Task Scheduler Tier** | Laravel Queue Worker (`taj_queue_worker`) & Scheduler (`taj_scheduler`) | Dedicated background CLI daemon draining Redis priority queues (`--queue=high,default,low`) for `ProvisionVirtualClassroom` (`high`), post-commit `ShouldBroadcast` events & notifications (`default`), and OpenAI session summaries/quizzes (`low`), paired with a dedicated `taj_scheduler` container running `php artisan schedule:work` (`classrooms:close-abandoned` every 5 minutes). |
| **3. Distributed State, Caching & Database Tier** | MySQL 8.0 (`mysql` / `SHARED_DB_NETWORK`) & Redis 7 (`taj_redis`) | InnoDB ACID financial ledger built on a **21-migration** schema (20 consolidated one-file-per-table baseline migrations + 8 `EXPLAIN`-backed admin portal indexes), executing synchronous bookings, configurable 80/20 escrow settlements, refunds, and payout freezes with Read/Write connection splitting (`sticky: true`), composite indexing (`idx_bookings_status_date`, `idx_bookings_booked_by_status_date`, `idx_support_tickets_status_created_at`, `idx_payout_requests_status_created_at`), SARGable date-range filtering, and pessimistic row locking (`lockForUpdate()`), paired with Redis 7 tagged caching (`DB 1`), isolated admin sessions (`SESSION_DRIVER=redis` on `DB 0`), AOF persistence (`appendfsync everysec`), and `volatile-lru` eviction protection. |
| **Cloud Object Storage & Persistent KYC Isolation** | Cloudflare R2 (`league/flysystem-aws-s3-v3`) & Named Volume `taj_storage_data` | S3-compatible Cloudflare R2 bucket streaming public user/admin avatars directly to browsers via Edge CDN with zero egress fees, while sensitive teacher KYC credentials (national IDs & degrees) remain inside the backend boundary on an isolated local private disk (`storage/app/private/kyc`) persisted across deploys via `taj_storage_data:/var/www/html/storage/app` and served only through fail-closed ephemeral HMAC-signed URLs. |
| **Real-Time Media Cloud (Zero Server Load)** | Agora SD-RTN (RTC/RTM) & Netless Cloud | **Direct browser-to-cloud streams**: Real-time 720p/120p simulcast video, independent screen sharing channel (`UID + 1_000_000_000`), WebSocket signaling, and collaborative vector whiteboard canvas (with rooms & tokens provisioned via Netless REST API v5). |
| **Cloud SaaS & Security Integrations** | Moyasar + Google reCAPTCHA v3 + Sentry + OpenAI | Saudi-compliant hosted checkout & payment escrow with HMAC-SHA256 signed webhooks, Google reCAPTCHA v3 bot protection, full-stack Sentry APM with first-party `/monitoring` tunneling and automated production source maps, and OpenAI `gpt-4o-mini` for 24/7 SSE-streamed grounded support chat, post-lesson summaries, and auto-graded quizzes. |

---

## Key Engineering Highlights

- **Atomic Halalas Financial Ledger & Configurable 80/20 Escrow Split:** All wallet debits, promo discounts, refunds, and teacher payouts compute in integer halalas (`int`) with a centralized commission rate (`config('taj.commission_rate', 0.20)`) to eliminate floating-point drift. Every transaction is append-only/immutable (`WalletTransaction`) with deterministic `provider_reference` keys (`booking_payment:{id}`, `booking_earnings:{id}`, `booking_refund:{id}`, `payout_freeze:{id}`, `payout_refund:{id}`) and a single-query `O(1)` SQL ledger reconciliation (`SUM(ROUND(amount * 100))`).
- **Pessimistic Row Locking & Concurrency Invariants:** Critical financial and scheduling paths (`BookingService`, `WalletService`, `PayoutService`, `TeacherSlotController`) serialize mutations with `lockForUpdate()` inside `DB::transaction()` to prevent double-bookings, overlapping slots, and balance overdrafts.
- **Idempotent Moyasar Webhooks:** Payment webhooks enforce HMAC-SHA256 / secret-token verification, re-query Moyasar's API (`15s` timeout) as the single source of truth, and guarantee once-only crediting via a database unique constraint on `provider_reference`.
- **Resilient Post-Commit Side-Effect Isolation (`DB::afterCommit`):** Notifications, WebSocket broadcasts (`BookingCreated`, `WalletUpdated`), virtual classroom pre-provisioning (`ProvisionVirtualClassroom`), and Redis cache-tag invalidations run strictly after transaction commit with per-action error isolation so transient infrastructure blips never fail committed financial writes.
- **Modular Next.js 15.3 Production Build (`104 kB` Shared First Load JS):** Compiles **`28` App Router routes** (`25` static + `3` dynamic, generating `29` static pages) with dynamic `ssr: false` code-splitting for Agora RTC/RTM and Netless Whiteboard SDKs, a memoized WCAG-accessible `ClassroomControlDock`, a single canonical SVG brand mark (`BrandLogo`), and dynamic SEO metadata routes (`sitemap.xml`, `robots.txt`, `manifest.webmanifest`).
- **Typed Domain Enums & Clean Exception Boundaries:** PHP 8.3 backed enums (`WalletTransactionType`, `PayoutStatus`) and typed `DomainException` subclasses separate predictable `400/403` domain responses from unexpected `500` infrastructure errors captured by Sentry.
- **Filament v3 Admin Portal Optimization & Full-Stack Core Web Vitals (`Phases 1–6`):** Self-hosted `Cairo Variable WOFF2` (`LocalFontProvider` + `<link rel="preload">` + `?v=filemtime` cache busting), additive `taj-a11y.js` synced across `SPA` & `Livewire Morph`, zero-CLS Dashboard/Profile layout reservations (`$isLazy = false` on banner/cached stats + exact `$placeholderHeight` + `FilePond` slot sizing), `S3/R2` synchronous `HEAD` elimination (`fetchFileInformation(false)` / `checkFileExistence(false)` / cached KYC sizes), `EXPLAIN`-verified indexes + `OPcache`/`Redis` session tuning, mobile-responsive tables (`visibleFrom('md')` + `PayoutRequest` details modal), and fast Nginx `404` for `/livewire/.*\.map$`.
- **Dual GitHub Actions CI/CD Quality Gates (`438` Automated Tests):** `.github/workflows/deploy-backend.yml` and `.github/workflows/ci-frontend.yml` enforce **Laravel Pint** across **`221` PHP files**, **`route:cache` & `config:cache`** verification, **`300` PHPUnit tests (`1,194` assertions)** against MySQL 8.0, TypeScript `tsc --noEmit`, ESLint, **`138` Jest tests across `30` test suites**, and a production `next build` as blocking gates prior to deployment.

---

## Quickstart (Docker 6-Service Stack)

The local environment orchestrates **6 services** (`laravel.test`, `mysql`, `redis`, `nextjs`, `queue`, `reverb`):

```bash
# 1. Configure environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Boot the full 6-service Docker stack
docker compose up -d --build

# 3. Prepare database & application key
docker compose exec laravel.test php artisan key:generate
docker compose exec laravel.test php artisan migrate --seed
```

### Run Tests & Quality Gates

```bash
# Backend: PHPUnit test suite (300 tests / 1,194 assertions) & Laravel Pint (221 files)
docker compose exec -T laravel.test php artisan test
docker compose exec -T laravel.test ./vendor/bin/pint --test

# Backend: Verify route & config caching compatibility
docker compose exec -T laravel.test php artisan route:cache \
  && docker compose exec -T laravel.test php artisan config:cache \
  && docker compose exec -T laravel.test php artisan optimize:clear

# Frontend: TypeScript, ESLint & Jest test suite (138 tests across 30 suites)
docker compose exec -T nextjs npx tsc --noEmit
docker compose exec -T nextjs npm run lint
docker compose exec -T -e CI=true nextjs npm test -- --watchAll=false
```

### Local Endpoints

- **Frontend (Next.js 15.3):** `http://localhost:3000`
- **Backend API (Laravel 12):** `http://localhost:8000/api/v1`
- **Admin Panel (Filament v3):** `http://localhost:8000/admin`

---

## Documentation

- **[Full Technical Guide & Architecture Reference](docs/TECHNICAL_GUIDE.md)** — Deep-dive system architecture, role sequence diagrams, architectural optimization matrix, test inventories, and release notes.
- **[Sentry APM & Error Tracking Setup](SENTRY_SETUP.md)** — Backend & Frontend Sentry configuration and monitoring guide.

---

## 👤 Author

<div align="center">
  <p>Architected & Engineered with ❤️ by <b>Eng. Ammar Al-Najjar (م. عمار النجار)</b></p>

  <p>
    <a href="https://ammar1993.vercel.app">
      <img src="https://img.shields.io/badge/Visit_My_Portfolio-3E7FFF?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Portfolio">
    </a>
    <a href="https://www.linkedin.com/in/ammar1993/">
      <img src="https://img.shields.io/badge/Connect_on_LinkedIn-0A66C2?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmZmZmZiI%2BPHBhdGggZD0iTTE5IDNhMiAyIDAgMCAxIDIgMnYxNGEyIDIgMCAwIDEtMiAySDVhMiAyIDAgMCAxLTItMlY1YTIgMiAwIDAgMSAyLTJoMTRtLS41IDE1LjV2LTUuM2EzLjI2IDMuMjYgMCAwIDAtMy4yNi0zLjI2Yy0uODUgMC0xLjg0LjUyLTIuMjggMS4zdi0xLjExaC0yLjc5djguMzdoMi43OXYtNC45M2MwLS43Ny42Mi0xLjQgMS4zOS0xLjRhMS40IDEuNCAwIDAgMSAxLjQgMS40djQuOTNoMi43NU02Ljg4IDguNTZhMS42OCAxLjY4IDAgMCAwIDEuNjgtMS42OGMwLS45My0uNzUtMS42OS0xLjY4LTEuNjlhMS42OSAxLjY5IDAgMCAwLTEuNjkgMS42OWMwIC45My43NiAxLjY4IDEuNjkgMS42OG0xLjM5IDkuOTR2LTguMzdINS41djguMzdoMi43N3oiLz48L3N2Zz4%3D&logoColor=white" alt="LinkedIn">
    </a>
    <a href="https://github.com/Ammar-1993">
      <img src="https://img.shields.io/badge/GitHub-Ammar--1993-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub">
    </a>
    <a href="mailto:ammaralnggar@gmail.com">
      <img src="https://img.shields.io/badge/Email-ammaralnggar%40gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email">
    </a>
  </p>
  <div align="center">
    <sub>All rights reserved © 2026 Engineer Ammar Al-Najjar</sub>
  </div>
</div>
