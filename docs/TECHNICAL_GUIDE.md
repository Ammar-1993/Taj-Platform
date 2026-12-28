<div align="center">
  <a href="https://www.taj-edu.online/" target="_blank" title="Go to Taj Platform">
    <img src="../frontend/public/icon.svg" alt="Taj Platform Logo" width="96" height="96" />
  </a>

  <br />
  <br />

  <h1>Taj Educational Platform <br/> (منصة تاج التعليمية)</h1>

  <p>
    <b>A Production-Grade, Arabic-First E-Learning Marketplace for Live 1-on-1 Tutoring.</b>
  </p>

  <p>
    <a href="#"><img src="https://img.shields.io/badge/Release-v2.7.0-emerald?style=for-the-badge&logo=git&logoColor=white" alt="Release v2.7.0" /></a>
    <a href="https://laravel.com"><img src="https://img.shields.io/badge/Laravel-12.70-FF2D20?style=for-the-badge&logo=laravel&logoColor=white" alt="Laravel 12.70" /></a>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-15.3-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://openai.com"><img src="https://img.shields.io/badge/OpenAI-gpt--4o--mini-412991?style=for-the-badge&logo=openai&logoColor=white" alt="OpenAI" /></a>
    <a href="https://filamentphp.com"><img src="https://img.shields.io/badge/Filament_V3-EAB308?style=for-the-badge&logo=filament&logoColor=white" alt="Filament" /></a>
    <a href="https://www.cloudflare.com"><img src="https://img.shields.io/badge/Cloudflare-R2_Storage-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare R2" /></a>
    <a href="https://www.agora.io"><img src="https://img.shields.io/badge/Agora-RTC%20%2F%20RTM-099DFD?style=for-the-badge&logo=agora&logoColor=white" alt="Agora" /></a>
    <a href="https://www.netless.link"><img src="https://img.shields.io/badge/Netless-Whiteboard-6C47FF?style=for-the-badge" alt="Netless Whiteboard" /></a>
    <a href="https://sentry.io"><img src="https://img.shields.io/badge/Sentry-Monitoring-362D59?style=for-the-badge&logo=sentry&logoColor=white" alt="Sentry" /></a>
    <a href="https://www.docker.com"><img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" /></a>
  </p>

  <p align="center" style="max-width: 800px; margin: 0 auto;">
    Taj connects students and parents in the MENA region with verified subject-specialist teachers for live, one-on-one tutoring. It ships with a fully-featured virtual classroom — HD video, adaptive screen sharing, and a real-time collaborative whiteboard — wrapped around a wallet-based economy with automated revenue splitting, built entirely with a native Arabic (RTL) experience.
  </p>
</div>

<br />

## 📖 Table of Contents

1. [🏗️ System Architecture](#️-system-architecture)
2. [⚡ Architectural Evolution & Optimization Matrix (v1.0 → v2.7)](#-architectural-evolution--optimization-matrix-v10--v27)
3. [🌐 Live Beta Access](#-live-beta-access)
4. [🆕 What's New](#-whats-new)
5. [✨ Key Features](#-key-features)
6. [🎓 Functional Requirements by Role](#-functional-requirements-by-role)
   - [🔄 Universal Authentication, Financial Ledger & Support Sequence](#-universal-authentication-financial-ledger--support-sequence)
   - [🔄 Student Discovery, Autonomous Booking & Classroom Attendance Sequence](#-student-discovery-autonomous-booking--classroom-attendance-sequence)
   - [🔄 Parent Account Governance, Escrow Funding & Supervision Sequence](#-parent-account-governance-escrow-funding--supervision-sequence)
   - [🔄 Teacher Lifecycle, Classroom Hosting & Settlement Sequence](#-teacher-lifecycle-classroom-hosting--earnings-settlement-sequence)
   - [🔄 Admin Super-User Governance & Operations Sequence](#-admin-super-user-governance--operations-sequence)
7. [🛠️ Technology Stack](#️-technology-stack)
8. [📊 Project Stats](#-project-stats)
9. [🚀 Getting Started](#-getting-started)
10. [🧪 Testing](#-testing)
11. [👤 Author](#-author)

---

## 🏗️ System Architecture

The platform operates on a high-performance decoupled monorepo architecture engineered for sub-second page loads, real-time media isolation, and financial integrity:

1. **ISR & Edge-Cached Presentation Layer**: Next.js 15.3 App Router & React 19.3 on Vercel combines **React Server Components (RSC)** with multi-tier **ISR & Edge CDN caching** (`300s–3600s` with on-demand `revalidateTag` / `revalidatePath` invalidation) for instant catalog rendering and dynamic OpenGraph SEO, alongside rich client-side state (TanStack Query) for authenticated interactive workflows.
2. **Direct-to-Cloud Real-Time Media (Zero Server Load)**: The virtual classroom (adaptive HD video, isolated screen sharing, and interactive Netless whiteboard) connects **directly, browser-to-cloud**, via Agora SD-RTN and Netless CDN — keeping the backend API 100% free of heavy media traffic and CPU load.
3. **Async Queue, Classroom Pre-Provisioning & Task Scheduler**: A background Redis queue worker (`ProvisionVirtualClassroom` on the `high` queue) pre-provisions Netless whiteboard rooms/tokens via REST API and locally pre-signs Agora RTC/RTM tokens into Redis ahead of time (with synchronous fallback in `ClassroomController`), ensuring instant cold-join Redis cache hits without blocking on external REST calls, while a dedicated `taj_scheduler` container (`php artisan schedule:work`) runs `classrooms:close-abandoned` every 5 minutes.
4. **ACID Financial Ledger & Synchronous Escrow Economy**: MySQL 8.0 executes overdraft-proof wallet transactions, bookings, configurable escrow releases (`config('taj.commission_rate', 0.20)` — default 80% teacher / 20% platform split), refunds, and payout freezes **synchronously inside atomic transactions** with pessimistic row locks (`lockForUpdate()`) and composite indexing (`idx_bookings_status_date`, `idx_bookings_booked_by_status_date`).
5. **Zero-Egress Cloud Storage & Persistent Isolated KYC Privacy**: Cloudflare R2 Object Storage (via S3-compatible API & `league/flysystem-aws-s3-v3`) stores and streams public user profile avatars directly to browsers through Cloudflare's global edge CDN with zero egress fees. Meanwhile, sensitive teacher KYC credentials (national ID & degrees) never leave the backend server boundary — they reside on an isolated local private disk (`kyc` / `storage/app/private/kyc`) persisted across container deployments via a Named Docker Volume (`taj_storage_data:/var/www/html/storage/app`), protected by attribute serialization masking (`$hidden`), fail-closed ephemeral HMAC-signed URLs, and zero direct web exposure.
6. **Hardened Multi-Stage Debian Runtime & High-Performance Admin Portal**: Production backend containers run on a Multi-Stage **PHP 8.3 FPM Debian** image (`Dockerfile.prod` with cached `npm ci` + native binding checks for `lightningcss`/`oxide`/`rollup`/`esbuild`), tuned `OPcache` (`max_accelerated_files = 20000`, `realpath_cache_size = 4096K`, `JIT` disabled to reclaim `16 MB` on `384M` / `1 vCPU`), a bounded FPM worker pool (`zz-taj-fpm.conf`, `pm.max_children = 6`), a shared Nginx security-headers snippet (`/etc/nginx/snippets/taj-security-headers.conf` enforcing modern OWASP CSP/HSTS headers) paired with fast `404` termination for `/livewire/.*\.map$`, Redis-backed admin sessions (`SESSION_DRIVER=redis` on `DB 0`), and a fully localized FilamentPHP v3 dashboard with self-hosted `Cairo Variable WOFF2` fonts, `taj-a11y.js` accessibility sync, zero-CLS widget/profile reservations, and mobile-responsive tables.
7. **Multi-Tier Tagged Invalidation & Cloud Security**: Redis 7 cache tags with automated Eloquent lifecycle hooks (`saved`, `deleted` via `DB::afterCommit`), Moyasar hosted checkout + HMAC-signed webhooks, Google reCAPTCHA v3 bot protection, and full-stack Sentry APM observability with first-party `/monitoring` tunneling.
8. **AI Guidance & Session Intelligence Engine**: OpenAI `gpt-4o-mini` integration with domain knowledge grounding ([`SupportKnowledgeBase`](../backend/app/Services/SupportKnowledgeBase.php)), rate-limited SSE REST API (`POST /api/v1/support/chat` with `throttle:15,1`), queued post-lesson summary & quiz generation (`GenerateSessionSummaryJob` on the `low` queue), interactive quiz auto-grading, and dual human support escalation (configurable WhatsApp & Support Ticket `/dashboard/support`).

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

## ⚡ Architectural Evolution & Optimization Matrix (v1.0 → v2.7)

The progression of Taj Educational Platform from **v1.0** to **v2.7** replaced client-side request waterfalls, synchronous classroom provisioning, ephemeral container disk storage, render-blocking external fonts, and incremental patch migrations with verifiable, production-hardened architectural patterns across Next.js 15.3, Laravel 12, Filament v3, MySQL 8.0, Redis 7, Nginx, and Docker:

### 📈 Verifiable Architectural Improvements

| Subsystem | v1.0 Baseline | v2.7 Production Architecture | Verified Engineering Outcome |
| :--- | :--- | :--- | :--- |
| **Storefront, App Router & SEO** | Pure CSR pages with blocking client Axios waterfalls | **Next.js 15.3 RSC + ISR** (`300s–3600s` + `/api/revalidate`), `sitemap.ts`, `robots.ts`, `manifest.ts`, deferred Support Chat & Echo, WCAG AA contrast/ARIA hardening | **`28` App Router routes** (`25` static + `3` dynamic, **`29` generated static pages**) with **`104 kB` shared First Load JS** and zero-CLS `DecorativeBackground` |
| **Admin Portal (Filament v3)** | External Bunny Fonts, `transition: all`, lazy above-the-fold widgets (`CLS 0.37`), sync S3 `HEAD` calls, mobile horizontal overflow | Self-hosted `Cairo Variable WOFF2` + `preload` + `?v=filemtime`, `taj-a11y.js` (`SPA` + `Livewire Morph`), eager banner/`DashboardStats` + `$placeholderHeight` + `FilePond` slot, `fetchFileInformation(false)` / `checkFileExistence(false)`, `visibleFrom('md')` + `PayoutRequest` modal | Eliminates external font blocking & sync `S3/R2` latency, stabilizes Dashboard/Profile `CLS`, preserves full mobile bank/IBAN access, and cuts `/livewire/*.map` at Nginx (`404`) |
| **Virtual Classroom & SDK Delivery** | Eager media SDK imports & synchronous join token signing | Dynamic `ssr: false` code-splitting + async `ProvisionVirtualClassroom` Redis pre-provisioning + memoized `ClassroomControlDock` | Heavy Agora/Netless SDKs isolated from non-classroom routes; pre-signed RTC/RTM/Netless tokens cached in Redis (`110m` TTL) |
| **Multi-Tier Read Caching & Sessions** | Direct uncached SQL queries & DB-backed sessions | **Tagged Redis 7 Cache** (`DB 1`) invalidated via `DB::afterCommit` + **Redis Admin Sessions** (`SESSION_DRIVER=redis` on `DB 0`) + 5-min `FinancialOverview` & 24h KYC size caches | Deterministic tag purging across catalog/dashboards and zero MySQL session reads/writes on admin requests |
| **Financial Ledger & Schema** | Float arithmetic, sequential loops, and 27 incremental migrations | Integer halalas (`int`), `lockForUpdate()`, `O(1)` SQL `SUM(ROUND(amount * 100))`, SARGable date ranges, **21 migrations** (`20` consolidated baseline + `8` `EXPLAIN`-backed admin indexes) | Zero floating-point drift, immutable `WalletTransaction` ledger, `Backward index scan` / `range` plans in MySQL 8 `EXPLAIN` |
| **Production Container & KYC Runtime** | Ephemeral container storage, unscheduled session cleanup, `OPcache 10k + JIT 16M` | Multi-Stage **PHP 8.3 FPM Debian** (`pm.max_children = 6`, `OPcache 20k`, `realpath_cache 4096K`, `JIT off`), hardened `node-builder`, Named Volume `taj_storage_data`, `taj_scheduler`, shared Nginx snippet | Persistent isolated `storage/app/private/kyc`, `+16 MB` reclaimed RAM on `1 vCPU`, fast Nginx `404` on `.map`, resilient CI Docker builds |
| **Automated Quality & CI Gates** | `69` PHPUnit tests / `28` Jest tests (manual runs) | Dual GitHub Actions workflows (`deploy-backend.yml` & `ci-frontend.yml`) with Pint, TypeScript, ESLint, MySQL 8 PHPUnit & Jest | **`300` PHPUnit tests (`1,194` assertions)** + **Pint (`221` files)** + **`138` Jest tests (`30` suites)** = **`438` automated tests** |

### 🔍 Core Engineering Drivers

1. **Next.js 15.3 & React 19.3 Hybrid RSC, ISR & Bundle Isolation:**
   - Public discovery and teacher profile routes render on the server using React Server Components with multi-tier ISR revalidation (`300s` slots, `600s` teacher catalog, `3600s` subjects/grade levels) and fail-closed on-demand tag/path invalidation (`/api/revalidate`).
   - Heavy browser-only classroom SDKs (`agora-rtc-sdk-ng`, `agora-rtm-sdk`, `white-web-sdk`) are dynamically imported (`ssr: false`) strictly inside `/classroom/[id]`, keeping the shared application baseline at **`104 kB` First Load JS** across all **`28` App Router routes**.
   - Dynamic metadata routes (`sitemap.xml`, `robots.txt`, `manifest.webmanifest`, canonical links, and server-rendered OpenGraph metadata) expose crawlable public pages while protecting private portals.

2. **WebRTC Token Decoupling, Background Pre-Provisioning & Abandoned Session Cleanup:**
   - Moved Netless room provisioning and Agora RTC/RTM token signing out of the synchronous HTTP join path into [`AgoraService`](../backend/app/Services/AgoraService.php) and [`WhiteboardService`](../backend/app/Services/WhiteboardService.php).
   - Background job `ProvisionVirtualClassroom` (`high` queue) pre-mints student, teacher, and teacher screen-share tokens into Redis (`110m` TTL) ahead of session start, with a seamless synchronous fallback inside `ClassroomController`.
   - Dedicated `taj_scheduler` container runs `php artisan schedule:work`, executing `classrooms:close-abandoned` every 5 minutes without relying on host cron configuration.

3. **Composite Database Indexing, Halalas Ledger & EXPLAIN-Backed Performance Schema:**
   - Built on **21 migrations** (20 consolidated one-file-per-table baseline migrations + `2026_12_27_080000_add_admin_portal_performance_indexes.php` adding 8 `EXPLAIN`-verified indexes across `bookings`, `support_tickets`, `payout_requests`, `users`, and `wallets`), SARGable half-open date-range filters (`BookingResource`), and selective eager-loading projections (`teacher:id,name,email`, `student:id,name,email`).
   - All financial mutations execute in integer halalas under `DB::transaction()` + `lockForUpdate()`, backed by an `O(1)` SQL `SUM(ROUND(amount * 100))` reconciliation query and configurable commission rate (`config('taj.commission_rate', 0.20)`).

4. **Post-Commit Side-Effect Isolation & Multi-Tier Tagged Redis Invalidation:**
   - Implemented `Cache::tags()` for discovery catalogs, grade levels, subjects, slots, and parent dashboards with Eloquent lifecycle hooks (`saved`, `deleted`) deferred via `DB::afterCommit` so external cache/broadcast blips never roll back committed database transactions.

---

## 🌐 Live Beta Access

- **🎓 Frontend (Students & Teachers)**: <a href="https://www.taj-edu.online/" target="_blank" rel="noopener noreferrer">Live Demo</a>
- **👑 Admin Dashboard Panel**: <a href="https://api.taj-edu.online/admin/login" target="_blank" rel="noopener noreferrer">Admin Login</a>
- **⚙️ Backend API Base URL**: <a href="https://api.taj-edu.online/" target="_blank" rel="noopener noreferrer">API Server</a>

---

## 🆕 What's New

### 🚀 Release v2.7.0 — Filament v3 Admin Portal 6-Phase Optimization, Full-Stack CWV/A11y Hardening & Docker Build Resilience
- **♿ Phase 1 — Filament Accessibility & Local Subject Placeholder (`PR #25`)** — Added `aria-label="الإجراءات"` on `ActionGroup` triggers across all 7 resources, created the idempotent `'self'`-hosted [`public/js/taj-a11y.js`](../backend/public/js/taj-a11y.js) synced across `SPA` (`livewire:navigated`) and `Livewire` DOM morph updates (`morph.updated`) for sidebar links, `ToggleColumn` switches, `IconColumn` cell buttons, and `/admin/profile` heading order, fixed dark-mode contrast (`dark:text-gray-200`) on `taj-info-widget.blade.php`, and replaced `ui-avatars.com` in `SubjectResource` with local [`/images/subject-placeholder.svg`](../backend/public/images/subject-placeholder.svg) + dynamic `alt` attributes.
- **🔤 Phase 2 — Self-Hosted `Cairo Variable WOFF2`, Preload & CSS Hardening (`PR #26`)** — Replaced external `fonts.bunny.net` on `/admin/*` with self-hosted `Cairo Variable WOFF2` subsets (`arabic`, `latin`, `latin-ext`) via Filament's `LocalFontProvider`, added `<link rel="preload" as="font">` matching [`cairo.css`](../backend/public/css/cairo.css), appended `?v=filemtime` cache-busting to `cairo.css` and `filament-custom.css` for Nginx `immutable` headers, and eliminated `transition: all` / `transition-all` across admin stylesheets and Blade components.
- **📐 Phase 3 — Dashboard & Profile `CLS` Elimination (`PR #27`)** — Assigned deterministic negative `$sort` orders (`-3`, `-2`) and eager rendering (`$isLazy = false`) to `TajAccountWidget`, `TajInfoWidget`, and cached `DashboardStats`; added 5-minute `Cache::remember` to `FinancialOverview`; configured pixel-matched `$placeholderHeight` values (`25.6875rem`, `8.875rem`, `24rem`) on remaining lazy widgets; and reserved the exact `8rem × 8rem` circular `FilePond` slot on `/admin/profile` without removing `imageEditor()` or `circleCropper()`.
- **⚡ Phase 4 — Measurement-Driven Backend `TTFB`, `S3/R2` & `OPcache` Tuning (`PR #28`)** — Eliminated synchronous remote `S3/R2` `HEAD` requests via `->fetchFileInformation(false)` (`CustomProfile`, `SubjectResource`) and `->checkFileExistence(false)` (`SubjectResource`); cached KYC document sizes (`kyc_size:{path}`, 24h TTL) in `teacher-verification-documents.blade.php`; added guarded reversible migration [`2026_12_27_080000_add_admin_portal_performance_indexes.php`](../backend/database/migrations/2026_12_27_080000_add_admin_portal_performance_indexes.php) (8 `EXPLAIN`-verified indexes) and SARGable half-open date-range filtering in `BookingResource`; tuned [`backend/php.ini`](../backend/php.ini) (`opcache.max_accelerated_files = 20000`, `realpath_cache_size = 4096K`, `opcache.jit = off` reclaiming `16 MB`); and switched production admin sessions to `SESSION_DRIVER=redis` (isolated on `DB 0`).
- **📱 Phase 5 & Phase 6 — Mobile Table Responsiveness & Fast Nginx `.map` 404 (`PR #29`, `PR #30`)** — Applied `visibleFrom('md')` + `toggleable()` to secondary columns across admin tables while adding a full `ViewAction` + `Infolist` details modal (`تفاصيل الطلب`) in `PayoutRequestResource` so mobile admins retain full access to `bank_name`, copyable `iban`, and `admin_notes`; and configured [`nginx-prod.conf`](../backend/docker/8.3/nginx-prod.conf) to short-circuit `/livewire/.*\.map$` with an instant `404` while inheriting all security headers.
- **🌐 Frontend CWV, WCAG AA Accessibility, Admin Portal Isolation & Docker Resilience (`PR #17`–`#24`, `PR #31`)** — Isolated admin accounts from public Sanctum SPA API login (`PR #18`), deferred Sentry Replay / Echo / `DeferredSupportChat` (`PR #19`, `PR #20`), converted `/register` to RSC and hardened WCAG AA contrast/ARIA/autofill + `/api/broadcasting/auth` (`PR #21`–`#24`), hardened [`Dockerfile.prod`](../backend/docker/8.3/Dockerfile.prod) `node-builder` layer caching and native binding verification (`PR #31`), and expanded automated verification to **`438` passing tests** (**`300` PHPUnit / `1,194` assertions** + **`138` Jest / `30` suites** + **Pint across `221` PHP files**).

### 🚀 Release v2.6.0 — Production Infrastructure Hardening, Modular Classroom Architecture, Brand Unification & Baseline Consolidation
- **🐳 Persistent KYC Volume, Dedicated Scheduler & Hardened PHP 8.3 FPM Debian Runtime** — Mounted a persistent Named Docker Volume (`taj_storage_data:/var/www/html/storage/app`) across `taj_admin_web`, `taj_queue_worker`, and the new `taj_scheduler` container (`php artisan schedule:work` running `classrooms:close-abandoned` every 5 minutes) with automated one-time migration in [`deploy-backend.yml`](../.github/workflows/deploy-backend.yml); bounded PHP-FPM workers via [`zz-taj-fpm.conf`](../backend/docker/8.3/zz-taj-fpm.conf) (`pm.max_children = 6` within a `384M` container budget); extracted a shared Nginx security-headers snippet ([`nginx-security-headers.conf`](../backend/docker/8.3/nginx-security-headers.conf) enforcing modern OWASP CSP, HSTS, Frame, Content-Type, Referrer, and Permissions-Policy headers); and hardened [`backend/.dockerignore`](../backend/.dockerignore) & [`Dockerfile.prod`](../backend/docker/8.3/Dockerfile.prod) (`chmod 775/750`, zero `.env` or dev `bootstrap/cache/*.php` leakage).
- **🧩 Frontend Modular Decomposition & WCAG Classroom Accessibility** — Decomposed `Whiteboard`, `AgoraCall`, `ClassroomPage`, and `TajSupportChatWidget` into focused single-responsibility modules and hooks; extracted a memoized `DockButton` inside `React.memo`-wrapped [`ClassroomControlDock.tsx`](../frontend/src/components/classroom/ClassroomControlDock.tsx) with explicit `type="button"`, Arabic `aria-label`, `aria-pressed` toggle states, `:focus-visible` rings, and `motion-reduce:*` compliance; and compiled **`28` App Router routes** (`25` static + `3` dynamic, **`29` static pages**) at **`104 kB` shared First Load JS**.
- **👑 Canonical Vector Brand Identity & Technical SEO Unification** — Standardized one Single-Source-of-Truth Royal Indigo & Golden Crown emblem across Next.js ([`BrandLogo.tsx`](../frontend/src/components/BrandLogo.tsx)), Laravel Blade (`<x-taj-brand-mark />`), Filament v3 Admin, favicons, PWA manifest icons, and Apple Touch icons, alongside dynamic App Router SEO endpoints ([`sitemap.ts`](../frontend/src/app/sitemap.ts), [`robots.ts`](../frontend/src/app/robots.ts), [`manifest.ts`](../frontend/src/app/manifest.ts)) and hardened backend `robots.txt`.
- **🗄️ Consolidated 20-Migration Schema & Centralized Commission Config** — Consolidated `27` incremental migrations into **20 clean one-file-per-table baseline migrations**, and unified platform commission configuration into [`config/taj.php`](../backend/config/taj.php) (`TAJ_COMMISSION_RATE=0.20`) shared between `BookingService` and Filament `DashboardStats`.
- **🧪 391 Automated Tests & Dual CI/CD Pipelines Green** — Verified **`280` PHPUnit tests (`1,035` assertions)** across `39` test files, **Laravel Pint across `214` PHP files**, and **`111` Jest tests across `20` test suites** across `.github/workflows/deploy-backend.yml` and `.github/workflows/ci-frontend.yml`.

### 🚀 Release v2.5.0 — Frontend Architectural Overhaul (DDD, SOLID, Security Hardening & Real-Time WebSockets)
- **🛡️ Edge Route Protection, DOM XSS Elimination & Payment Verification** — Added Next.js Edge Middleware ([`middleware.ts`](../frontend/src/middleware.ts)) protecting `/dashboard/*` and `/classroom/*` routes; replaced `dangerouslySetInnerHTML` in [`TajSupportChatWidget`](../frontend/src/components/support/TajSupportChatWidget.tsx) with safe React AST node rendering; hardened `/api/revalidate` ([`route.ts`](../frontend/src/app/api/revalidate/route.ts)) with fail-closed `REVALIDATION_SECRET` enforcement and constant-time comparison; required backend invoice verification on `/dashboard/top-up/success`; and added client-side MIME/size validation (`JPG/PNG/PDF`, max `5MB`) for KYC document uploads.
- **🧱 Domain-Driven Design (DDD), DIP Service Layer & Centralized Query Key Factory** — Unified strict domain types in [`src/types/index.ts`](../frontend/src/types/index.ts), abstracted client token persistence into [`tokenStorage.ts`](../frontend/src/lib/tokenStorage.ts) (synchronizing `localStorage` with a `SameSite=Lax` cookie for Edge Middleware), decoupled UI pages from raw `axios`/`localStorage` calls, and centralized all TanStack Query keys in [`queryKeys.ts`](../frontend/src/lib/queryKeys.ts).
- **⚡ Real-Time WebSockets (`useEcho`) & Cache Invalidation Synchronization** — Fixed stale callback closures and channel re-subscription lifecycle in [`useEcho.ts`](../frontend/src/hooks/useEcho.ts), wired `disconnectEcho()` into the logout flow in [`AuthContext.tsx`](../frontend/src/context/AuthContext.tsx), and unified React Query cache invalidation across [`useDashboardData.ts`](../frontend/src/hooks/useDashboardData.ts), [`TeacherProfileClient.tsx`](../frontend/src/components/teachers/TeacherProfileClient.tsx), [`ReviewModal.tsx`](../frontend/src/components/dashboard/ReviewModal.tsx), and [`children/page.tsx`](../frontend/src/app/dashboard/children/page.tsx).
- **🧩 SOLID Auth & Registration Unification + Synchronous Form Validation** — Created pure synchronous validators ([`validators.ts`](../frontend/src/lib/validators.ts)) and a reusable [`useRecaptcha`](../frontend/src/hooks/useRecaptcha.ts) hook, eliminating async React state closure validation bypasses on `/login` and `/register/*`, and consolidated 3 duplicated registration routes into a single role-driven [`RegistrationForm`](../frontend/src/components/auth/RegistrationForm.tsx) (shrinking each registration route bundle below `900 B`).
- **💎 Dashboard, Classroom & Financial Domain Unification** — Extracted [`financialUtils.ts`](../frontend/src/lib/financialUtils.ts), [`WalletSecondaryCards.tsx`](../frontend/src/components/dashboard/wallet/WalletSecondaryCards.tsx), and [`ClassroomControlDock.tsx`](../frontend/src/components/classroom/ClassroomControlDock.tsx) while eliminating 11 dead legacy components.
- **🧪 Comprehensive Frontend Test Suite Expansion** — Expanded Jest + React Testing Library coverage across auth validation, token storage, query keys, WebSocket hooks, financial utilities, and classroom controls (subsequently expanded in v2.6.0 to **`111` passing tests across `20` test suites**).

### 🚀 Release v2.4.0 — Enterprise Security Hardening, Business Logic Maturity & Ledger Immutability
- **🛡️ OWASP ZAP Remediation & HTTP Security Hardening** — Enforced strict Content-Security-Policy (CSP) whitelisting Agora RTC/RTM, Netless, Moyasar, and Google reCAPTCHA; implemented `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, and cloaked Nginx/PHP server banners (`server_tokens off`, `expose_php = Off`).
- **📦 Framework Core Upgrade (Laravel 12.70)** — Upgraded Laravel framework from `12.56.0` to `12.70.0`, eliminating all known vulnerability audit advisories.
- **⏱️ Virtual Classroom Scheduling Guard & Integrity** — Enforced strict scheduled entry window checks ([`isWithinClassroomWindow()`](../backend/app/Models/Booking.php)) permitting access only within 15 minutes prior to session until 30 minutes post-scheduled end; engineered anti-premature session completion guards to prevent teachers from marking uncommenced lessons as completed.
- **🎥 Agora WebRTC Role Isolation & Reverb Channel Security** — Hardened token generation in [`AgoraService`](../backend/app/Services/AgoraService.php) with strict publisher/subscriber role separation (students/teachers get publisher tokens; parent observer mode receives audience tokens), enforced 90-minute TTL with safety margin, and protected Laravel Reverb private channels with strict policy authorization.
- **💰 ACID Ledger Immutability & Financial Precision** — Enforced ledger immutability on [`WalletTransaction`](../backend/app/Models/WalletTransaction.php) (throwing `LogicException` on attempted update or deletion to guarantee an untampered audit trail), encapsulated atomic debit/credit operations, added pessimistic row locking (`lockForUpdate()`) for wallet reconciliations and promo codes, and enforced strict decimal precision regex (`regex:/^\d+(\.\d{1,2})?$/`) on Moyasar payments with sanitized external payment errors.
- **🔐 Atomic User Onboarding, Admin Self-Lockout Guard & reCAPTCHA v3** — Wrapped user registration within `DB::transaction()` with automatic rollback on email/profile failures, verified the explicit `'register'` action in Google reCAPTCHA v3 payloads, and added defense-in-depth guards in [`UserResource`](../backend/app/Filament/Resources/UserResource.php) and [`User`](../backend/app/Models/User.php) preventing administrators from deactivating or deleting their own account.
- **🔒 Dedicated Isolated KYC Filesystem Disk & Secure Admin Stream** — Isolated sensitive teacher national IDs and academic degrees to a dedicated private disk (`app/private/kyc`) with `'serve' => false`, attribute serialization masking (`$hidden` in [`TeacherProfile`](../backend/app/Models/TeacherProfile.php)), and engineered authenticated temporary signed route streaming ([`TeacherKycDocumentController`](../backend/app/Http/Controllers/Admin/TeacherKycDocumentController.php)) for confidential administrative verification and download.
- **🛰️ Sentry First-Party Tunneling & Circuit Breakers** — Enabled `/monitoring` first-party telemetry tunneling in [`next.config.mjs`](../frontend/next.config.mjs) and [`instrumentation-client.ts`](../frontend/src/instrumentation-client.ts) to bypass regional ISP/ad-blocker filtering and eliminate client retry storms.
- **🧹 Dead Code Pruning & Controller Hygiene** — Pruned 10 empty scaffolding stubs from `app/Http/Controllers/` to streamline API codebase maintainability.
- **🧪 Security & Domain Test Expansion** — Added dedicated Feature and Unit security suites covering signed KYC streaming, ledger immutability, admin self-lockout protection, payment decimal precision, and Agora role isolation (part of the current **`280` PHPUnit tests / `1,035` assertions** suite).

### 🚀 Release v2.3.0 — Taj AI Support Assistant, AI Session Summaries & Automated Quizzes
- **🤖 Taj AI Support Assistant ("مساعد تاج الذكي")** — Engineered an interactive, 24/7 AI conversational support widget powered by OpenAI `gpt-4o-mini`, grounded in platform knowledge ([`SupportKnowledgeBase`](../backend/app/Services/SupportKnowledgeBase.php)), rate-limited via `throttle:15,1` (`POST /api/v1/support/chat`), and styled with custom Markdown parsing and quick suggestion chips.
- **🚨 Dual Human Support Escalation Mechanism** — Implemented automatic intent detection for complex refunds and official complaints, instantly presenting users with direct WhatsApp support (configured via `SUPPORT_WHATSAPP_NUMBER`) and internal ticket routing (`/dashboard/support`).
- **📝 AI Session Summaries & Interactive Quizzes** — Integrated automated post-lesson AI session summary generation and auto-graded interactive quizzes ([`SessionSummaryController`](../backend/app/Http/Controllers/Api/SessionSummaryController.php), [`SessionSummaryModal`](../frontend/src/components/dashboard/ai/SessionSummaryModal.tsx), [`InteractiveQuiz`](../frontend/src/components/dashboard/ai/InteractiveQuiz.tsx)).
- **🛡️ Production Container & UI Positioning Resilience** — Resolved fixed drawer layout geometry (`bottom-[88px] sm:bottom-24 z-[60]`), added active classroom route guards (`/classroom/*`), and updated GitHub Actions CI/CD for zero-downtime Docker Compose rolling updates on production deployments.
- **🧪 100% Automated Test Suites Green** — Expanded test suite to **124 passing backend tests (400 assertions)** via PHPUnit and **40 passing frontend tests across 7 test suites** via Jest (100% passing).

### 🚀 Release v2.2.0 — Cloudflare R2 Cloud Storage, Dynamic Admin Avatar & Luxury Dashboard Polish
- **☁️ Cloudflare R2 Object Storage Integration** — Migrated public user and administrator avatars from local container storage to Cloudflare R2 via `league/flysystem-aws-s3-v3`, achieving S3-compatible zero-egress cloud storage and edge CDN delivery across MENA (while teacher KYC documents were subsequently isolated onto the private local `kyc` disk in v2.4.0 and backed by `taj_storage_data` in v2.6.0).
- **👑 Dynamic Admin Avatar & Profile Management** — Implemented dedicated administrative profile management (`/admin/profile`) allowing platform administrators to upload, preview, and update their personal avatars stored directly in Cloudflare R2, with automatic fallback to UI-Avatars.
- **💎 Modern Luxury Dashboard UI/UX** — Upgraded Filament admin dashboard widgets (`DashboardStats`, `FinancialOverview`, `LatestBookings`) with modern glassmorphism styling (`backdrop-filter: blur(12px)`), clickable deep-linking filters, clean minimalist descriptions, aligned widget heights, and eliminated visual clutter and redundant text.
- **🛡️ Livewire Staging & Security Hardening** — Configured Livewire temporary file upload staging to local disk before streaming to R2, whitelisted `blob:` worker sources and `*.cloudflarestorage.com` / `*.r2.dev` across production Nginx CSP and Next.js `remotePatterns`.
- **🧪 100% Automated Test Suite Green** — Expanded test coverage to **94 passing backend tests (283 assertions)** via PHPUnit and **33 passing frontend tests across 5 suites** via Jest (100% passing).

### 🚀 Release v2.1.0 — Next.js 15.3, React 19 Modernization & Administrative Governance
- **⚡ Next.js 15.3.9 & React 19.3.0 Major Upgrade** — Upgraded the entire frontend framework from Next.js 14 to Next.js 15.3.9 with React 19.3.0, leveraging React 19 compiler optimizations, modern client hooks, and stricter hydration validations.
- **🛡️ Custom React 19 Legacy Compatibility Shim for Whiteboard** — Engineered an architectural bridge ([`react19-legacy-compat.ts`](../frontend/src/lib/react19-legacy-compat.ts)) bridging `ReactDOM.render` to `createRoot` and deferring `unmountComponentAtNode` using `setTimeout(0)` to satisfy React 19's render-cycle invariants for `white-web-sdk`.
- **🔄 Async Request APIs Migration** — Upgraded all dynamic App Router routes ([`classroom/[id]`](../frontend/src/app/classroom/[id]/page.tsx), [`teachers/[id]`](../frontend/src/app/teachers/[id]/page.tsx), and [`reset-password`](../frontend/src/app/reset-password/page.tsx)) to natively resolve `params: Promise<{ id: string }>` via `await` and `<Suspense>`.
- **🔇 Webpack BannerPlugin Noise Filter for Agora RTM** — Injected a module-level pre-evaluation filter in Webpack ([`next.config.mjs`](../frontend/next.config.mjs)) to suppress expected dev-only noise codes (`-10015`, `-10023`, `assertRoomIsConnected`) before third-party SDK loggers capture `console.error`.
- **👑 Administrative Governance & Escrow Resolution** — Added Filament admin actions to resolve abandoned sessions (with instant escrow release to teachers or full wallet refunds to students/parents), unified resource actions into an ergonomic vertical-ellipsis `ActionGroup`, enhanced the User Wallet modal with comprehensive financial metrics, and integrated the royal crown brand logo.
- **🧪 100% Automated Test Suites Green** — Full test coverage with **89 backend tests (275 assertions)** via PHPUnit and **33 frontend tests across 5 suites** via Jest (100% passing).

### 🚀 Release v2.0.0 — Major Architecture & Performance Overhaul
- **⚡ Next.js Hybrid RSC Architecture & Edge SWR** — Migrated public discovery and teacher catalog pages from pure client-side rendering to React Server Components with parallel edge pre-fetching (`stale-while-revalidate`), eliminating client-side request waterfalls and enabling dynamic OpenGraph SEO metadata previews.
- **🛡️ Dedicated Agora WebRTC Token Service & Atomic Redis Caching** — Encapsulated all RTC, RTM, and screen-sharing token lifecycles into [`AgoraService`](../backend/app/Services/AgoraService.php) with channel-isolated cache keys and a 110-minute TTL safety margin, eliminating cold-join CPU bottlenecks.
- **⚡ Database Optimization & Tagged Redis Caching** — Added composite indexing on `bookings` (`idx_bookings_booked_by_status_date`), grouped nested SQL `orWhere` conditions, and cached read-heavy Parent and Teacher dashboard queries with automated Eloquent lifecycle invalidation.
- **🔄 On-Demand Edge Cache Invalidation** — Added `/api/revalidate` route handler with secret key authentication for instant edge cache purging upon backend catalog changes.
- **🧪 100% Automated Test Suite Green** — Full test coverage with 83 passing PHPUnit tests (248 assertions) and 28 frontend Jest tests.

---

Recent additions that take the platform beyond a basic booking-and-video app:

- **🖊️ Interactive Whiteboard** — A real-time collaborative whiteboard (Netless `white-web-sdk`) inside every classroom, with drawing tools, live cursor sync between teacher and student, undo/redo support, and automatic reconnection on network drops.
- **📡 Adaptive Network Resilience** — A multi-layer video quality system that smooths out network quality readings, switches to a low-resolution simulcast stream automatically, re-encodes the outgoing video in real time (from 720p down to 120p), and prioritizes audio over video when bandwidth is critically low — all without interrupting the call.
- **🖥️ Isolated Screen Sharing** — Screen share runs on a fully separate media connection from the camera feed, so presenting a slide deck never competes with — or degrades — the main video call.
- **🛰️ Full-Stack Error & Performance Monitoring** — Sentry is wired into both the Laravel backend and the Next.js frontend, with Source Maps uploaded on every Vercel production deploy for precise stack traces.
- **💰 Automated Revenue Split** — Every completed session automatically credits the teacher's wallet with their share (80%) and retains the platform commission — no manual reconciliation required.
- **🔒 Race-Condition-Safe Booking** — Atomic, database-transaction-locked slot reservation prevents double-booking even under concurrent requests.

---

## ✨ Key Features

- 🔐 **Full RBAC** — Four distinct roles (Student, Teacher, Parent, Admin) via Spatie Permissions, each with its own dashboard and capabilities.
- 📹 **Live HD Video Tutoring** — Low-latency audio/video sessions via Agora RTC, with automatic token renewal mid-session.
- 🖊️ **Real-Time Interactive Whiteboard** — Synchronized drawing, shapes, and text between teacher and student powered by Netless; teacher controls drawing tools, students follow in real time.
- 🖥️ **Dedicated Screen Sharing** — Independent media channel so screen shares stay smooth regardless of camera bandwidth.
- ☁️ **Cloudflare R2 & Persistent Private KYC Storage** — S3-compatible Cloudflare R2 object storage for public user/admin profile avatars with zero egress fees, paired with an isolated local private disk (`storage/app/private/kyc` persisted via the `taj_storage_data` Docker volume) and ephemeral HMAC-signed admin routes for confidential teacher KYC verification documents.
- 📅 **Race-Condition-Safe Booking** — Atomic, transaction-locked slot booking that makes double-booking the same time slot impossible.
- 💳 **Wallet-Based Economy** — A central wallet system for students, parents, and teachers, backed by an overdraft-proof transaction ledger.
- 💰 **Automated Payouts & Configurable Revenue Share** — Sessions automatically split earnings between teacher and platform (`config('taj.commission_rate', 0.20)`) on completion; teachers can request payouts to their bank account.
- 💵 **Moyasar Payment Integration** — Saudi-market payment gateway for wallet top-ups, with signed webhook verification and idempotent crediting.
- 👨‍👩‍👧 **Parent-Managed Sub-Accounts** — Parents can link multiple children, fund their wallets, and toggle independent booking permissions per child.
- ⭐ **Mandatory Review System** — Students are prompted to rate their teacher after every completed session.
- 👑 **Custom Admin Panel & Profile Customization** — A fully Arabic-localized FilamentPHP dashboard with dynamic admin avatar uploads, KYC verification, dispute resolution, refunds, and platform-wide analytics.
- 🤖 **Taj AI Support Assistant ("مساعد تاج الذكي")** — Interactive 24/7 AI chatbot powered by OpenAI `gpt-4o-mini`, grounded in domain knowledge, with dual human support escalation (configurable WhatsApp via `SUPPORT_WHATSAPP_NUMBER` & Support Ticket `/dashboard/support`).
- 📝 **AI Session Summaries & Quizzes** — Automated post-lesson AI session summary generation and auto-graded interactive quizzes with role-tailored student/teacher view permissions.
- 🌍 **100% Arabic, RTL-Native UI** — Every screen, label, and system notification is built RTL-first for the MENA region.
- 🛰️ **Production-Grade Monitoring** — Sentry error tracking and performance tracing across both frontend and backend, with Source Maps for precise stack traces.

---

## 🎓 Functional Requirements by Role

### 🌐 Common Features (All Users)

- Secure, token-based authentication (Laravel Sanctum) with rate-limited login/registration.
- Role-aware dashboards summarizing schedules, wallet balance, and notifications.
- Full transaction history for every wallet movement (top-ups, deductions, earnings, refunds).
- Native RTL Arabic interface throughout.

#### 🔄 Universal Authentication, Financial Ledger & Support Sequence

The sequence diagram below illustrates the shared core operational workflows executed across all authenticated personas (Students, Parents, and Teachers) on Taj Educational Platform: Throttled Laravel Sanctum Token Authentication, Role-Aware Session Hydration & Real-Time RTL UI State, Centralized Wallet Ledger & Transaction History, Real-Time Notification Polling & Read Mutation, Customer Support Ticketing, and Secure Token Revocation on Logout.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'fontFamily': 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'fontSize': '15px',
    'primaryTextColor': '#F8FAFC',
    'lineColor': '#64748B',
    'actorBkg': '#1E293B',
    'actorBorder': '#475569',
    'actorTextColor': '#F8FAFC',
    'signalColor': '#64748B',
    'signalTextColor': '#F8FAFC',
    'noteBkgColor': '#1E293B',
    'noteBorderColor': '#475569',
    'noteTextColor': '#F8FAFC',
    'activationBkgColor': '#334155',
    'activationBorderColor': '#64748B'
  }
}}%%
sequenceDiagram
    autonumber
    actor User as 👤 Platform User (Any Role)
    participant FE as 💻 Next.js Client App (RTL Arabic)
    participant API as 🔌 Laravel REST API
    participant DB as 🗄️ MySQL (InnoDB Ledger)
    participant Redis as ⚡ Redis (Rate Limit & Cache)
    participant Cloudflare as ☁️ Cloudflare R2 Storage
    participant Support as 🎧 Support & Notifications

    Note over User,Redis: ── 1. Throttled Authentication & Sanctum Token Issuance ──
    User->>FE: Enter Credentials (Email & Password)
    FE->>API: POST /api/v1/auth/login {email, password}
    API->>Redis: Check Rate Limiter (throttle:login)
    alt Exceeded 5 Failed Attempts
        API-->>FE: 429 Too Many Requests (Lockout for 60 seconds)
    else Valid Credentials
        API->>DB: SELECT user FROM users WHERE email = ?
        API->>DB: Hash::check(password, user.password)
        API->>DB: UPDATE users SET last_login_at = now(), last_login_ip = ip
        API->>DB: INSERT INTO personal_access_tokens (Sanctum Token)
        API-->>FE: 200 OK {token, user: {id, name, roles, wallet}}
        FE->>FE: Persist token via tokenStorage (localStorage + SameSite=Lax cookie) and set Axios Authorization header
    end

    Note over User,Cloudflare: ── 2. Session Hydration & Cloud-Hosted Avatar Storage ──
    FE->>API: GET /api/v1/auth/me (Bearer Token)
    API->>DB: Eager load user roles, permissions and role profiles
    API-->>FE: 200 OK (Hydrate client role state and Arabic RTL UI)
    opt Profile Avatar Upload & Edge CDN Delivery
        User->>FE: Select New Profile Avatar (Image File)
        FE->>API: POST /api/v1/profile/avatar (Multipart Form)
        API->>Cloudflare: Stream image to Cloudflare R2 Bucket (avatars/{hash}.webp)
        Cloudflare-->>API: 200 OK (Public Edge CDN URL)
        API->>DB: UPDATE users SET avatar_url = r2_public_url
        API-->>FE: 200 OK {avatar_url}
        FE-->>User: Instant Profile Avatar Display via Edge CDN
    end
    User->>FE: Open Wallet Screen (/wallet)
    FE->>API: GET /api/v1/wallet?type=&page=1
    API->>DB: SELECT balance FROM wallets WHERE user_id = user.id
    API->>DB: SELECT transactions FROM wallet_transactions WHERE wallet_id = ? ORDER BY created_at DESC
    API-->>FE: 200 OK {balance, transactions: [deposits, withdrawals, earnings, refunds]}

    Note over User,Support: ── 3. Notification Polling & Read Status Mutation ──
    Note over Support,DB: System events (bookings, payouts, escrow) dispatch Database Notifications
    FE->>API: GET /api/v1/notifications (Unread alerts)
    API->>DB: SELECT notifications WHERE notifiable_id = user.id AND read_at IS NULL
    API-->>FE: 200 OK (Unread notification count and badge list)
    User->>FE: Click on notification item
    FE->>API: POST /api/v1/notifications/{id}/read
    API->>DB: UPDATE notifications SET read_at = now() WHERE id = ?
    API-->>FE: 200 OK {status: 'success'}

    Note over User,DB: ── 4. Customer Support Ticketing & Secure Session Termination ──
    opt Submit Customer Support Ticket
        User->>FE: Fill Support Request (Subject, Description, optional booking_id)
        FE->>API: POST /api/v1/support-tickets {subject, description, booking_id}
        API->>DB: INSERT INTO support_tickets (user_id, status: 'open')
        API-->>FE: 201 Created (Ticket submitted for support team investigation)
    end
    User->>FE: Click "Logout"
    FE->>API: POST /api/v1/auth/logout
    API->>DB: DELETE FROM personal_access_tokens WHERE id = currentAccessToken.id
    API-->>FE: 200 OK (Session invalidated successfully)
    FE->>FE: Purge tokenStorage (localStorage + cookie), disconnectEcho(), and clear TanStack Query cache
```

---

### 👨‍🎓 Student Features

- Search and filter teachers by subject, grade level, and availability.
- Book a session directly from a teacher's live calendar, paid instantly from wallet balance.
- Join a live classroom with video, audio, screen sharing, and the interactive whiteboard — no external app required.
- Rate and review the teacher after each completed session.

#### 🔄 Student Discovery, Autonomous Booking & Classroom Attendance Sequence

The sequence diagram below illustrates the end-to-end operational journey of a Student on Taj Educational Platform: High-speed Next.js Edge Server Component discovery, race-condition-safe autonomous slot booking with escrow wallet deduction, pre-provisioned classroom entry with Agora WebRTC and Netless whiteboard follower synchronization, independent screen share reception, and mandatory post-session atomic review submission.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'fontFamily': 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'fontSize': '15px',
    'primaryTextColor': '#F8FAFC',
    'lineColor': '#64748B',
    'actorBkg': '#1E293B',
    'actorBorder': '#475569',
    'actorTextColor': '#F8FAFC',
    'signalColor': '#64748B',
    'signalTextColor': '#F8FAFC',
    'noteBkgColor': '#1E293B',
    'noteBorderColor': '#475569',
    'noteTextColor': '#F8FAFC',
    'activationBkgColor': '#334155',
    'activationBorderColor': '#64748B'
  }
}}%%
sequenceDiagram
    autonumber
    actor Student as 👨‍🎓 Student
    participant FE as 💻 Next.js Client App (Edge RSC)
    participant API as 🔌 Laravel REST API
    participant DB as 🗄️ MySQL (InnoDB Ledger)
    participant Redis as ⚡ Redis (Tags & Tokens)
    participant Agora as 📹 Agora SD-RTN / RTM
    participant Netless as 🖊️ Netless Whiteboard
    actor Teacher as 👨‍🏫 Teacher

    Note over Student,Redis: ── 1. Edge Catalog Discovery & Real-Time Slot Exploration ──
    Student->>FE: Browse Teachers by Subject & Grade (/discovery/teachers)
    FE->>Redis: Next.js Edge Server Component (ISR Cache revalidate: 600s)
    Note over FE,Redis: Server-Rendered HTML (Zero initial client waterfall)
    Student->>FE: Open Teacher Profile & Select Date
    FE->>API: GET /api/v1/discovery/teachers/{id}/slots
    API->>Redis: Cache::tags(['teacher_slots'])->remember(15m TTL)
    API-->>FE: 200 OK (Available bookable slots)

    Note over Student,Teacher: ── 2. Autonomous Escrow Booking & Race-Condition Safe Lock ──
    Student->>FE: Click "Book Slot" (Apply Promo Code optional)
    FE->>API: POST /api/v1/bookings {teacher_slot_id, promo_code}
    critical Atomic Database Transaction (Pessimistic Locking)
        API->>DB: SELECT slot FROM teacher_slots FOR UPDATE
        API->>DB: Check slot.status is available
        API->>DB: Validate student wallet balance covers net_paid
        API->>DB: WalletService::processTransaction(student, -net_paid, 'withdrawal')
        API->>DB: INSERT INTO bookings (student_id, teacher_id, net_paid, status: 'scheduled')
        API->>DB: UPDATE teacher_slots SET status = 'booked'
    end
    API->>Redis: Queue::dispatch(ProvisionVirtualClassroom)
    API->>Teacher: Dispatch NewBookingNotification & BookingCreated event
    API->>Redis: Invalidate Cache::tags(['teacher_slots', 'teachers'])
    API-->>FE: 201 Created (Booking confirmed and slot locked)

    Note over Student,Netless: ── 3. Live Classroom Entry & Follower Whiteboard Sync ──
    Note over Redis,API: Pre-provisioned Agora RTC/RTM tokens & Netless room cached (110m TTL)
    Student->>FE: Click "Enter Classroom" (/classroom/[id])
    FE->>API: GET /api/v1/bookings/{id}/classroom
    API->>DB: Atomically set student_joined_at = now()
    API->>Redis: Fetch pre-generated student tokens (RTC, RTM, Netless Reader Token)
    Note over API,Redis: Pre-Provisioned Redis Token Cache Hit
    API-->>FE: 200 OK (agora_channel, uid, tokens, whiteboard reader payload)

    par Real-Time Media Initialization
        FE->>Agora: Join RTC Channel as Host (Adaptive video & mic)
        Agora-->>Teacher: Stream student audio & webcam feed
    and Netless Follower Mode Whiteboard
        FE->>Netless: Join Whiteboard as Reader (roomInstance.setViewMode(Follower))
        Netless-->>FE: Synchronize teacher drawing strokes (disableSerialization = true for observer)
    and Real-Time Signaling & Visibility Sync
        FE->>Agora: Connect RTM Channel (Listen for 'whiteboard_toggle')
        Agora-->>FE: Teacher toggles whiteboard -> Auto-flip visibility
    end

    loop Every 30 Seconds
        FE->>API: POST /api/v1/bookings/{id}/heartbeat (last_heartbeat_at = now())
        API-->>FE: 200 OK
    end

    opt Receive Teacher Screen Share
        Agora-->>FE: Teacher publishes on screen UID (teacherUid + 1,000,000,000)
        FE-->>Student: Display high-resolution screen share in independent canvas
    end

    Note over Student,DB: ── 4. Session Conclusion & Atomic Teacher Rating Update ──
    Teacher->>API: PATCH /api/v1/bookings/{id}/complete (status: 'completed')
    FE-->>Student: Prompt "Rate your experience with Teacher"
    Student->>FE: Submit Rating (1-5 Stars) & Feedback Comment
    FE->>API: POST /api/v1/reviews {booking_id, rating: 5, comment: 'ممتاز جداً'}
    critical Atomic Review & Rating Calculation (Row Locking)
        API->>DB: Verify booking completed and user is authorized student
        API->>DB: INSERT INTO reviews (booking_id, student_id, teacher_id, rating: 5)
        API->>DB: SELECT profile FROM teacher_profiles FOR UPDATE
        API->>DB: Recalculate average_rating and increment reviews_count
    end
    API->>Redis: Invalidate Cache::tags(['teachers', 'discovery'])
    API-->>FE: 200 OK (Review recorded and teacher public rating updated)
```

---

### 👨‍👩‍👧‍👦 Parent Features

- Create and manage multiple linked child (student) accounts.
- Top up the family wallet via Moyasar and allocate spending allowances per child.
- Grant or revoke a child's ability to book and pay for sessions independently.
- Monitor a child's schedule, attendance, and the reviews they've left.

#### 🔄 Parent Account Governance, Escrow Funding & Supervision Sequence

The sequence diagram below illustrates the end-to-end operational workflows executed by a Parent on Taj Educational Platform: Child Sub-Account Provisioning & Permission Control, Moyasar Escrow Wallet Top-Up & Idempotent Crediting, Proxy Booking on Behalf of Children with Pessimistic Locking, High-Performance Dashboard Telemetry Caching, and 24-Hour Prior Cancellation with Automated Escrow Refunds.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'fontFamily': 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'fontSize': '15px',
    'primaryTextColor': '#F8FAFC',
    'lineColor': '#64748B',
    'actorBkg': '#1E293B',
    'actorBorder': '#475569',
    'actorTextColor': '#F8FAFC',
    'signalColor': '#64748B',
    'signalTextColor': '#F8FAFC',
    'noteBkgColor': '#1E293B',
    'noteBorderColor': '#475569',
    'noteTextColor': '#F8FAFC',
    'activationBkgColor': '#334155',
    'activationBorderColor': '#64748B'
  }
}}%%
sequenceDiagram
    autonumber
    actor Parent as 👨‍👩‍👧 Parent
    participant FE as 💻 Next.js Client App
    participant API as 🔌 Laravel REST API
    participant Gateway as 💳 Moyasar Gateway
    participant DB as 🗄️ MySQL (InnoDB Ledger)
    participant Redis as ⚡ Redis (Tags & Cache)
    actor Child as 👨‍🎓 Child (Student)
    actor Teacher as 👨‍🏫 Teacher

    Note over Parent,Child: ── 1. Child Sub-Account Provisioning & Permission Control ──
    Parent->>FE: Add Child (Name, Email, Password, Grade Level)
    FE->>API: POST /api/v1/parent/children {name, email, password, grade_level_id}
    critical DB Transaction: Atomic Child Account Creation
        API->>DB: INSERT INTO users (parent_id, role: student)
        API->>DB: INSERT INTO wallets (user_id: child, balance: 0.00)
        API->>DB: INSERT INTO student_profiles (grade_level_id, can_book_independently: false)
    end
    API->>Redis: Invalidate Cache::tags(['parent_dashboard', 'parent_{id}'])
    API-->>FE: 201 Created (Child account linked and configured)
    opt Toggle Autonomous Booking Permission
        Parent->>FE: Toggle "Allow Independent Booking"
        FE->>API: PATCH /api/v1/parent/children/{id}/toggle-permission
        API->>DB: UPDATE student_profiles SET can_book_independently = true/false
        API->>Redis: Invalidate Cache::tags(['parent_dashboard', 'parent_{id}'])
        API-->>FE: 200 OK (Booking permission updated)
    end

    Note over Parent,Gateway: ── 2. Moyasar Wallet Top-Up & Idempotent Crediting ──
    Parent->>FE: Enter Top-Up Amount (e.g. 500 SAR)
    FE->>API: POST /api/v1/payments/create {amount: 500}
    API->>Gateway: POST /v1/invoices {amount: 50000, metadata: {user_id, type: 'wallet_topup'}}
    Gateway-->>API: 200 OK {invoice_id, checkout_url}
    API-->>FE: Return checkout_url
    Parent->>Gateway: Complete Payment (Mada / Visa 3D-Secure OTP)
    Gateway->>API: Signed Webhook (HMAC-SHA256): payment_completed
    critical Atomic Wallet Deposit (Idempotency Guard)
        API->>DB: Check if invoice transaction already processed
        API->>DB: UPDATE wallets SET balance = balance + 500 WHERE user_id = parent
        API->>DB: INSERT INTO wallet_transactions (type: deposit, amount: 500)
    end
    API->>Redis: Invalidate Cache::tags(['parent_dashboard', 'parent_{id}'])
    API-->>Gateway: 200 OK (Webhook Acknowledged)
    FE->>API: POST /api/v1/payments/verify {id: invoice_id}
    API-->>FE: 200 OK (Live parent balance updated)

    Note over Parent,Teacher: ── 3. Proxy Booking & Escrow Deduction on Behalf of Child ──
    Parent->>FE: Select Subject, Teacher & Slot for Child
    FE->>API: POST /api/v1/bookings {teacher_slot_id, child_id, promo_code}
    critical Atomic Slot Reservation & Escrow Deduction (Pessimistic Locking)
        API->>DB: SELECT slot FROM teacher_slots FOR UPDATE
        API->>DB: Verify parent wallet balance covers net_paid
        API->>DB: WalletService::processTransaction(parent, -net_paid, 'withdrawal')
        API->>DB: INSERT INTO bookings (student_id: child, booked_by_id: parent, status: 'scheduled')
        API->>DB: UPDATE teacher_slots SET status = 'booked'
    end
    API->>Redis: Queue::dispatch(ProvisionVirtualClassroom)
    API->>Teacher: Dispatch NewBookingNotification & BookingCreated event
    API->>Redis: Invalidate Cache::tags(['teacher_slots', 'parent_dashboard', 'parent_{id}'])
    API-->>FE: 201 Created (Booking confirmed with student assigned to child)

    Note over Parent,DB: ── 4. Dashboard Telemetry & 24h Cancellation Refund ──
    Parent->>FE: Open Parent Dashboard (/parent/dashboard)
    FE->>API: GET /api/v1/parent/dashboard?page=1
    API->>Redis: Fetch cached telemetry (Cache::tags(['parent_dashboard', 'parent_{id}']))
    Note over API,Redis: Tagged Redis Cache Hit (Aggregated spending & children schedules)
    API->>DB: Live read parent wallet balance (bypasses cache for real-time accuracy)
    API-->>FE: 200 OK {total_spent, bookings, wallets, parent_balance}
    opt 24-Hour Prior Cancellation & Escrow Refund
        Parent->>FE: Click "Cancel Session"
        FE->>API: PATCH /api/v1/bookings/{id}/cancel
        API->>DB: Verify session start time is at least 24 hours in future
        critical Atomic Cancellation & Escrow Refund
            API->>DB: SELECT booking FOR UPDATE
            API->>DB: UPDATE bookings SET status = 'cancelled'
            API->>DB: UPDATE teacher_slots SET status = 'available'
            API->>DB: WalletService::processTransaction(parent, +net_paid, 'refund')
        end
        API->>Redis: Invalidate Agora RTC/RTM & Netless room tokens
        API->>Redis: Invalidate Cache::tags(['parent_dashboard', 'teacher_slots'])
        API-->>FE: 200 OK (Full refund credited back to parent wallet)
    end
```

---

### 👨‍🏫 Teacher Features

- Complete KYC onboarding by uploading identification and academic credentials for admin verification.
- Manage a weekly availability calendar for bookable slots.
- Host the virtual classroom: video, screen sharing, and full whiteboard drawing control.
- Automatically receive 80% of each session's payment directly into their wallet upon marking it complete, with the option to request payouts to a bank account.

#### 🔄 Teacher Lifecycle, Classroom Hosting & Earnings Settlement Sequence

The sequence diagram below illustrates the end-to-end operational lifecycle of a Teacher on Taj Educational Platform: KYC profile verification, availability slot management, pre-provisioned virtual classroom entry via cached WebRTC and Netless tokens, independent screen sharing, mid-session silent token renewal, atomic 80% escrow earnings release, and bank payout requests.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'fontFamily': 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'fontSize': '15px',
    'primaryTextColor': '#F8FAFC',
    'lineColor': '#64748B',
    'actorBkg': '#1E293B',
    'actorBorder': '#475569',
    'actorTextColor': '#F8FAFC',
    'signalColor': '#64748B',
    'signalTextColor': '#F8FAFC',
    'noteBkgColor': '#1E293B',
    'noteBorderColor': '#475569',
    'noteTextColor': '#F8FAFC',
    'activationBkgColor': '#334155',
    'activationBorderColor': '#64748B'
  }
}}%%
sequenceDiagram
    autonumber
    actor Teacher as 👨‍🏫 Teacher
    participant FE as 💻 Next.js Client App
    participant API as 🔌 Laravel REST API
    participant KYCDisk as 🔒 Private KYC Disk (app/private/kyc)
    participant DB as 🗄️ MySQL (InnoDB Ledger)
    participant Redis as ⚡ Redis (Tokens & Cache)
    participant Agora as 📹 Agora SD-RTN / RTM
    participant Netless as 🖊️ Netless Whiteboard
    actor Student as 👨‍🎓 Student

    Note over Teacher,API: ── 1. KYC Profile Submission & Availability Scheduling ──
    Teacher->>FE: Complete Profile (Bio, Subject, National ID, Degree)
    FE->>API: POST /api/v1/profile/teacher (Multipart Form)
    API->>KYCDisk: Store Encrypted/Private KYC Files (visibility: private, serve: false)
    KYCDisk-->>API: 200 OK (Isolated Storage Paths, Hidden from Public JSON)
    API->>DB: UPDATE teacher_profiles (is_verified = false, docs saved)
    Note over API,DB: Awaits Admin Verification via Filament Dashboard
    API-->>FE: 200 OK (Under Review)
    Teacher->>FE: Publish Available Slots (Date & Time Window)
    FE->>API: POST /api/v1/teacher/slots {slot_date, start_time, end_time}
    API->>DB: Check Overlaps & INSERT teacher_slots (status: available)
    API->>Redis: Invalidate Cache::tags(['teacher_slots', 'teacher_{id}'])
    API-->>FE: 201 Created (Slots live on public booking calendar)

    Note over Teacher,Student: ── 2. Live Classroom Entry & Zero-Latency Media Connect ──
    Note over Redis,API: Booking confirmed & provisioned in advance by ProvisionVirtualClassroom job
    Teacher->>FE: Click "Join Classroom" (/classroom/[id])
    FE->>API: GET /api/v1/bookings/{id}/classroom
    API->>DB: Atomically set teacher_joined_at = now(), status = in_progress
    API->>Redis: Fetch pre-generated tokens (RTC, RTM, Screen, Whiteboard Admin)
    Note over API,Redis: Pre-Provisioned Redis Token Cache Hit
    API-->>FE: 200 OK (agora_channel, uid, tokens, whiteboard payload)

    par Real-Time Media Initialization
        FE->>Agora: Join RTC Channel as Host (Adaptive 720p/120p video & mic)
        Agora-->>Student: Low-latency audio & video stream
    and Whiteboard Canvas Initialization
        FE->>Netless: Join Whiteboard as Admin (disableSerialization = false)
        Netless-->>Student: Synchronize live drawing strokes & cursor
    and RTM Signaling & State Sync
        FE->>Agora: Connect RTM Channel (Broadcast 'whiteboard_toggle')
        Agora-->>Student: Synchronize UI state & canvas visibility
    end

    loop Every 30 Seconds
        FE->>API: POST /api/v1/bookings/{id}/heartbeat (last_heartbeat_at = now())
        API-->>FE: 200 OK
    end

    Note over Teacher,Agora: ── 3. Dedicated Screen Sharing & Mid-Session Token Refresh ──
    Teacher->>FE: Toggle "Share Screen"
    FE->>Agora: Publish screen capture on dedicated UID (teacherUid + 1,000,000,000)
    Note over FE,Agora: Dual-stream enabled (480p low / 1080p high) - isolated from webcam track
    Agora-->>Student: Receive dedicated screen sharing track

    opt Mid-Session Silent Token Renewal (Expiry Callback)
        FE->>API: GET /api/v1/bookings/{id}/refresh-token
        API->>Redis: AgoraService::refreshTokens(channel, uid, isTeacher: true)
        API-->>FE: 200 OK (fresh RTC & Screen tokens)
        FE->>Agora: client.renewToken(token) & screenClient.renewToken(screenToken)
    end

    Note over Teacher,DB: ── 4. Session Completion, 80% Revenue Release & Payout ──
    Teacher->>FE: Click "Complete Lesson"
    FE->>API: PATCH /api/v1/bookings/{id}/complete
    critical Atomic Database Transaction (Pessimistic Locking)
        API->>DB: SELECT booking FOR UPDATE
        API->>DB: UPDATE bookings SET status = 'completed', completed_at = now()
        Note over API: Calculate teacher share & platform commission (config('taj.commission_rate', 0.20))
        API->>DB: WalletService::processTransaction(teacher, +80%, 'class_earnings')
    end
    API-->>FE: 200 OK (Wallet balance credited immediately)
    Teacher->>FE: Submit Bank Payout Request (Amount min 50 SAR, Bank Name, IBAN)
    FE->>API: POST /api/v1/wallet/payouts {amount, bank_name, iban}
    API->>DB: Withhold amount & INSERT payout_requests (status: pending)
    API-->>FE: 201 Created (Payout request logged for Admin wire transfer audit)
```
---

### 🛡️ Admin (Super User) Features

- Review and verify (or reject) teacher KYC applications.
- Full visibility into all bookings, users, and platform-wide revenue — with retained platform commission tracked automatically.
- Process teacher payout requests and issue manual refunds.
- Manage the subject and grade-level catalog available across the platform.
- Monitor system health and error rates via the integrated Sentry dashboard.

#### 🔄 Admin Super-User Governance & Operations Sequence

The sequence diagram below illustrates the administrative workflows executed by Platform Administrators through the FilamentPHP v3 dashboard: Teacher KYC Verification & Edge Catalog Propagation, Dispute Resolution & Atomic Escrow Refund Override, and Teacher Payout Reconciliation.

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'fontFamily': 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'fontSize': '15px',
    'primaryTextColor': '#F8FAFC',
    'lineColor': '#64748B',
    'actorBkg': '#1E293B',
    'actorBorder': '#475569',
    'actorTextColor': '#F8FAFC',
    'signalColor': '#64748B',
    'signalTextColor': '#F8FAFC',
    'noteBkgColor': '#1E293B',
    'noteBorderColor': '#475569',
    'noteTextColor': '#F8FAFC',
    'activationBkgColor': '#334155',
    'activationBorderColor': '#64748B'
  }
}}%%
sequenceDiagram
    autonumber
    actor Admin as 👑 Admin (Super User)
    participant Filament as 🖥️ Filament v3 Panel
    participant Storage as ☁️ Cloudflare R2 & Private KYC Disk
    participant Service as ⚙️ Backend Services
    participant DB as 🗄️ MySQL (InnoDB Ledger)
    participant Redis as ⚡ Redis (Tags & Cache)
    participant Edge as 🌐 Next.js Edge (Vercel)
    actor Teacher as 👨‍🏫 Teacher
    actor Student as 👨‍🎓 Student

    Note over Admin,Edge: ── 1. Teacher KYC Verification & Edge Catalog Propagation ──
    Admin->>Filament: Inspect KYC application (National ID & Degree)
    Filament->>Storage: Request 15m HMAC-Signed Route (TeacherKycDocumentController)
    Storage-->>Filament: Stream Private KYC Document Binary Preview / Download (Cached Size)
    Admin->>Filament: Click "Approve Teacher" (is_verified = true)
    Filament->>DB: UPDATE teacher_profiles SET is_verified = true
    Note over DB,Redis: Eloquent booted() lifecycle hook triggers
    DB->>Redis: Cache::tags(['teachers', 'discovery'])->flush()
    Filament->>Edge: POST /api/revalidate {tag: 'teachers', secret: KEY}
    Edge-->>Filament: 200 OK (Edge SWR Cache Purged)
    Filament-->>Admin: Success: Teacher instantly live in public search catalog

    Note over Admin,Student: ── 2. Dispute Resolution & Atomic Escrow Refund Override ──
    Student->>Filament: Submit dispute / attendance grievance
    Admin->>Filament: Open BookingResource -> Click "Force Cancel & Refund"
    Filament->>Service: BookingService::cancelBooking(booking, adminUser)
    critical Atomic Database Transaction (Pessimistic Locking)
        Service->>DB: SELECT booking FOR UPDATE
        Service->>DB: UPDATE bookings SET status = 'cancelled'
        Service->>DB: UPDATE teacher_slots SET status = 'available'
        Service->>DB: WalletService::processTransaction(payer, +net_paid, 'refund')
    end
    Service->>Redis: AgoraService::invalidateTokens(channel, teacher, student)
    Service->>Redis: Invalidate Whiteboard Tokens (admin, reader)
    Service->>Student: Dispatch Refund Notification & Update Balance
    Service-->>Filament: Return Cancelled & Refunded Status
    Filament-->>Admin: Alert: "Full refund processed & slot restored to available"

    Note over Admin,Teacher: ── 3. Teacher Payout Audit & Settlement Reconciliation ──
    Teacher->>Filament: Request bank withdrawal (from 80% earned balance)
    Admin->>Filament: Review PayoutRequestResource (Table or Mobile Details Modal — Bank & IBAN)
    alt Approved & Wire Transferred
        Admin->>Filament: Click "Mark as Transferred"
        Filament->>DB: UPDATE payout_requests SET status = 'transferred'
        Filament->>Teacher: Dispatch PayoutProcessedNotification
    else Rejected (Invalid IBAN / Non-Compliant)
        Admin->>Filament: Click "Reject & Refund" (Enter reason)
        Filament->>DB: UPDATE payout_requests SET status = 'rejected'
        Filament->>DB: WalletService::processTransaction(teacher, +amount, 'deposit')
        Filament->>Teacher: Dispatch Rejection Notification with Admin Reason
    end
    Filament-->>Admin: Payout lifecycle finalized & ledger balanced

    Note over Admin,Storage: ── 4. Admin Profile Management & Dynamic Cloud Avatar ──
    opt Admin Profile & Avatar Customization
        Admin->>Filament: Access Profile Page (/admin/profile) & Select Image
        Filament->>Filament: Stage Upload via Local Temporary Disk (livewire.disk)
        Filament->>Storage: Stream Image to Cloudflare R2 Bucket (avatars/{hash}.jpg)
        Storage-->>Filament: 200 OK (Public Edge CDN URL)
        Filament->>DB: UPDATE users SET avatar_url = cdn_url WHERE id = admin.id
        Filament-->>Admin: Dynamic Avatar Live Across Admin Header & Welcome Widgets
    end
```

---

## 🛠️ Technology Stack

### Backend (`/backend`)

> **Core:** Laravel 12.70 • PHP 8.3 FPM Debian (`Dockerfile.prod` hardened `node-builder`, OPcache `20,000` files, `realpath_cache 4096K`, `JIT` disabled, `zz-taj-fpm.conf` `pm.max_children = 6`) • MySQL 8.0 (Read/Write Split, 21 Migrations)
> **Admin & Security:** Filament V3 (Self-Hosted `Cairo Variable WOFF2`, `taj-a11y.js`, Zero-CLS Widgets, Mobile Tables) • Laravel Sanctum • Spatie Permission • Shared Nginx Security Headers (`nginx-security-headers.conf`) + Fast `404` for `/livewire/.*\.map$`
> **Cloud & Private Storage:** Cloudflare R2 Object Storage (`league/flysystem-aws-s3-v3`, `fetchFileInformation(false)` / `checkFileExistence(false)`) & Persistent Named Volume `taj_storage_data` (`storage/app/private/kyc` with 24h cached sizes)
> **Real-Time & Media:** Laravel Reverb WebSockets • Agora RTC/RTM Token Generation • Netless Whiteboard REST API
> **Payments & Ledger:** Moyasar Payment Gateway (SAR) • Integer Halalas Ledger (`config('taj.commission_rate', 0.20)`)
> **Sessions, Async Queue & Scheduler:** Redis 7 Admin Sessions (`SESSION_DRIVER=redis` on `DB 0`) • Laravel Priority Queues (`high,default,low`) on **Redis 7** (`taj_queue_worker`) + Dedicated Task Scheduler (`taj_scheduler` running `php artisan schedule:work`)
> **AI & Intelligence Engine:** OpenAI API (`gpt-4o-mini` SSE Streaming) • `SupportKnowledgeBase` grounding engine
> **Monitoring:** Sentry (`sentry/sentry-laravel`)
> **Quality & Testing:** PHPUnit (`php artisan test`) — **300 tests, 1,194 assertions** across 44 test files + **Laravel Pint** across **221 PHP files**

### Frontend (`/frontend`)

> **Core:** Next.js 15.3 (App Router, Edge Middleware, **28 routes** / **29 static pages** / **104 kB** shared First Load JS) • React 19.3 • TypeScript 5 (strict mode)
> **Architecture & State:** Domain-Driven Design (`src/types`) • Centralized Query Key Factory (`src/lib/queryKeys.ts`) • Token Storage Abstraction (`src/lib/tokenStorage.ts`) • TanStack Query • Axios
> **Styling, Brand & SEO:** Tailwind CSS 3.4 • Canonical Vector Brand Mark (`BrandLogo.tsx`) • Dynamic `sitemap.ts`, `robots.ts`, `manifest.ts` • SOLID Role-Driven Auth (`RegistrationForm`)
> **Live Classroom:** `agora-rtc-sdk-ng` (video/audio/screen share) • `agora-rtm-sdk` (cursor & event sync) • `white-web-sdk` (modular whiteboard hooks + React 19 compatibility shim) • Memoized WCAG-accessible `ClassroomControlDock`
> **AI Support & Real-Time:** On-demand Taj AI Support Assistant (`DeferredSupportChat`, SSE streaming & safe AST rendering) • Lazy-loaded Laravel Echo (`useEcho` with lifecycle cleanup)
> **Monitoring:** `@sentry/nextjs` with `/monitoring` first-party tunnel, deferred Replay & Source Maps
> **Quality & Testing:** TypeScript (`tsc --noEmit`) • ESLint • Jest + React Testing Library — **138 tests across 30 test suites** (100% passing)

---

## 📊 Project Stats

| Metric                   | Details                                                          |
| :------------------------ | :--------------------------------------------------------------- |
| **🚀 Architecture**       | Monorepo (Next.js 15.3 App Router + Laravel 12 API + Reverb WebSockets) |
| **📦 Frontend Build**     | 28 App Router routes (25 static + 3 dynamic · 29 static pages · 104 kB First Load JS) |
| **🔐 Role Support**       | Admin, Teacher, Student, Parent                                  |
| **🤖 AI Capabilities**    | 24/7 SSE AI Support Assistant + AI Session Summaries & Quizzes   |
| **☁️ Cloud & KYC Storage**| Cloudflare R2 (Public Avatars) & `taj_storage_data` Volume (`storage/app/private/kyc`) |
| **📡 Video/Audio**        | Agora RTC — adaptive bitrate, simulcast-enabled                  |
| **🖊️ Whiteboard**         | Netless `white-web-sdk` — real-time collaborative                |
| **💳 Payments**           | Moyasar (SAR, Saudi market) with HMAC webhook verification       |
| **🔁 Queue & Scheduler**  | `taj_queue_worker` (`high,default,low`) + `taj_scheduler` (`schedule:work`) |
| **🛰️ Monitoring**         | Sentry — full-stack with `/monitoring` tunnel & Source Maps      |
| **🌍 Localization**       | 100% Arabic (RTL-native interface)                               |
| **🛡️ Security**           | Next.js Edge Middleware + Sanctum + Spatie RBAC + Nginx CSP/HSTS snippet |
| **🧪 Backend Tests**      | 300 tests · 1,194 assertions (PHPUnit, 44 files) + Laravel Pint (221 PHP files) |
| **🧪 Frontend Tests**     | 138 tests · 30 test suites (Jest + React Testing Library)        |
| **⚙️ CI/CD & Deployment** | GitHub Actions (`deploy-backend.yml` & `ci-frontend.yml`) → DigitalOcean VPS (Docker) & Vercel |

---

## 🚀 Getting Started

The recommended way to boot up the complete Taj Platform stack (Frontend, Backend, and Database) is using **Docker Compose**.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/) v2+
- **Node.js 20+** (for local frontend development outside Docker)
- **PHP 8.3 & Composer** (for local backend development outside Docker)

### 1. Clone the Repository

```bash
git clone https://github.com/Ammar-1993/Taj-Platform.git
cd Taj-Platform
```

### 2. Configure Backend Environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and fill in: 

| Variable | Purpose |
|---|---|
| `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` | Database connection credentials |
| `FILESYSTEM_DISK` | Default storage driver (`s3` for Cloudflare R2 in production, `public` for local) |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Cloudflare R2 S3-compatible API access token credentials |
| `AWS_DEFAULT_REGION` | Cloudflare R2 region (`auto`) |
| `AWS_BUCKET` | Cloudflare R2 bucket name (`taj-platform`) |
| `AWS_ENDPOINT` | Cloudflare R2 S3 API endpoint (`https://<account_id>.r2.cloudflarestorage.com`) |
| `AWS_URL` | Public CDN URL for Cloudflare R2 bucket (`https://<bucket-domain>.r2.dev`) |
| `AGORA_APP_ID` / `AGORA_APP_CERTIFICATE` | Agora credentials used to generate RTC/RTM tokens for the classroom |
| `WHITEBOARD_SDK_TOKEN` | Netless SDK token used to create whiteboard rooms and mint room tokens |
| `MOYASAR_PUBLISHABLE_KEY` / `MOYASAR_SECRET_KEY` / `MOYASAR_WEBHOOK_SECRET` | Moyasar payment gateway credentials and webhook signature verification |
| `FRONTEND_URL` | Used for CORS and for building Moyasar payment redirect URLs |
| `QUEUE_CONNECTION` | Set to `redis` for production-grade async job processing |
| `CACHE_STORE` | Set to `redis` (`DB 1`) for tagged catalog, dashboard, and KYC metadata caching |
| `SESSION_DRIVER` | Set to `redis` in production (keep `SESSION_CONNECTION` unset/`default` on `DB 0`, isolated from `CACHE_STORE` `DB 1`) |
| `REDIS_HOST` / `REDIS_PORT` | Redis server connection (defaults work with Docker Compose) |
| `WHITEBOARD_REGION` | Netless whiteboard region (defaults to `sg` for MENA latency optimization) |
| `RECAPTCHA_SECRET_KEY` | Google reCAPTCHA v3 secret key used on backend registration verification |
| `TAJ_COMMISSION_RATE` | Platform commission ratio on completed bookings (defaults to `0.20` for 80/20 teacher/platform split) |
| `SUPPORT_WHATSAPP_NUMBER` | Human support escalation WhatsApp number exposed to the AI Support Assistant |
| `OPENAI_API_KEY` / `OPENAI_MODEL` / `OPENAI_ORGANIZATION` | OpenAI credentials and model selection (`gpt-4o-mini`) for AI Support Assistant and session summaries |
| `SENTRY_LARAVEL_DSN` | Backend error/performance monitoring (optional) |
| `ADMIN_ALERT_EMAIL` | Recipient for alerts when classroom provisioning fails after all retries (optional, but recommended) |

### 3. Configure Frontend Environment

```bash
cp frontend/.env.example frontend/.env
```

Edit `frontend/.env` and fill in:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL — **must include the `/api/v1` prefix**, e.g. `http://localhost:8000/api/v1` |
| `INTERNAL_API_URL` | Internal backend API URL for Docker container SSR / Server Components, e.g. `http://laravel.test/api/v1` |
| `REVALIDATION_SECRET` | Secret token required by `/api/revalidate` for fail-closed on-demand ISR cache invalidation |
| `NEXT_PUBLIC_AGORA_APP_ID` | Agora App ID for video/audio classrooms |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Google reCAPTCHA site key used on auth forms |
| `NEXT_PUBLIC_WHITEBOARD_APP_IDENTIFIER` | Netless App Identifier for the interactive whiteboard |
| `NEXT_PUBLIC_WHITEBOARD_REGION` | Netless region (defaults to `sg`, closest to MENA users) |
| `NEXT_PUBLIC_REVERB_APP_KEY` / `NEXT_PUBLIC_REVERB_HOST` / `NEXT_PUBLIC_REVERB_PORT` / `NEXT_PUBLIC_REVERB_SCHEME` | Laravel Reverb WebSockets connection parameters for real-time Echo channels |
| `NEXT_PUBLIC_SENTRY_DSN` | Frontend error monitoring DSN (optional) |
| `SENTRY_AUTH_TOKEN` | Allows Sentry to upload Source Maps on Vercel production builds (optional) |
| `SENTRY_PROJECT` / `SENTRY_ORG` | Sentry project slug and organization slug — required for Source Map uploads |

### 4. Launch the Docker Environment

```bash
docker compose up -d --build
```

> **What this spins up:**
>
> - 🗄️ **MySQL 8.0** — port `3307` on the host, mapped to `3306` inside the container (to avoid conflicts with any local MySQL install)
> - 🔴 **Redis** — port `6390` on the host, mapped to `6379` inside the container
> - 🐘 **Laravel API Server (`laravel.test`)** — port `8000`
> - ⚡ **Laravel Reverb WebSockets (`reverb`)** — port `8080` for real-time private Echo broadcasts
> - ⚙️ **Laravel Queue Worker (`queue`)** — runs `php artisan queue:work redis` automatically in the background for classroom provisioning and event notifications
> - ⚛️ **Next.js Client** — port `3000`. The `nextjs` container automatically runs `npm install --legacy-peer-deps && npm run dev` on every startup — **no manual `npm install` step is needed inside Docker.** The first `docker compose up` will take noticeably longer while dependencies install; subsequent restarts are fast.

### 5. Backend Setup & Seeding

The Laravel container does **not** auto-run Composer or migrations — this step is manual:

```bash
# Enter the Laravel container
docker compose exec laravel.test bash

# Install PHP dependencies and generate the app key
composer install
php artisan key:generate

# Run migrations and seed initial data (verified teacher accounts, subjects, etc.)
php artisan migrate --seed
```

> 💡 **Automated Queue Worker:** Classroom provisioning (whiteboard room creation and Agora/Netless token pre-generation) runs asynchronously through Laravel's queue system. Under Docker Compose, the dedicated `queue` worker container runs this automatically. If running the backend locally outside Docker, start a worker with:
> ```bash
> php artisan queue:work redis --sleep=3 --tries=5 --max-time=3600
> ```

### 6. (Alternative) Running the Frontend Outside Docker

If you prefer to run the frontend directly on your machine instead of inside the `nextjs` container:

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

### Local Development Endpoints

- **Frontend App:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000/api/v1](http://localhost:8000/api/v1)
- **Filament Admin Panel:** [http://localhost:8000/admin](http://localhost:8000/admin)

---

## 🧪 Testing

### Backend — PHPUnit

The backend test suite uses **PHPUnit** via `php artisan test` with an in-memory **SQLite** database (configured in `phpunit.xml`) so no running MySQL server is required.

```bash
# Inside the Docker container:
docker compose exec laravel.test php artisan test

# Or directly if PHP is installed locally:
cd backend
php artisan test
```

**Current results:** `300 tests · 1,194 assertions` (across 44 test files) + Laravel Pint (`221` PHP files) — all passing ✅

The suite covers:

| Test File | Area |
|---|---|
| `tests/Feature/Admin/AdminBackendPerformanceHardeningTest.php` | Guarded index migration reversibility, KYC size caching, S3/R2 metadata bypass, SARGable date filter & `php.ini` OPcache/JIT |
| `tests/Feature/Admin/AdminMobileTableResponsivenessTest.php` | Mobile `visibleFrom('md')` breakpoints across 8 tables & `PayoutRequest` details modal (`bank_name`, `iban`, `admin_notes`) |
| `tests/Feature/Admin/DashboardWidgetsStabilityTest.php` | Deterministic widget `$sort` order, eager/lazy flags, reserved `$placeholderHeight` & `FinancialOverview` 5-min caching |
| `tests/Feature/Admin/TeacherKycDocumentTest.php` | Secure signed URL document streaming & authenticated admin KYC preview/download |
| `tests/Feature/Admin/UserManagementSecurityTest.php` | Admin self-deactivation/deletion lockout prevention, token revocation & panel authorization |
| `tests/Feature/AdminProfileTest.php` | Dynamic admin avatar resolution, storage URL generation & fallback |
| `tests/Feature/ApiRoutingHardeningTest.php` | API v1 route hardening, fallback JSON 404 boundaries & throttle enforcement |
| `tests/Feature/Auth/RegistrationTest.php` | User registration, atomic transactions, reCAPTCHA v3 action validation |
| `tests/Feature/Auth/LoginRouteResilienceTest.php` | Unauthenticated guest fallbacks & JSON API enforcement |
| `tests/Feature/Auth/SecurityHardeningTest.php` | Active user check, token revocation on password change, fail-closed KYC URLs |
| `tests/Feature/BookingAuthorizationTest.php` | Role-based booking ownership, cancellation & completion authorization policies |
| `tests/Feature/BookingLifecycleTest.php` | Full booking → session → completion → escrow payout flow |
| `tests/Feature/BookingServiceTest.php` | Race-condition-safe slot reservation |
| `tests/Feature/BroadcastingAuthTest.php` | Sanctum `/api/broadcasting/auth` channel authorization & participant isolation |
| `tests/Feature/ClassroomAccessTest.php` | Token generation, classroom join, time window guards, Agora token refresh |
| `tests/Feature/DiscoveryTest.php` | Teacher search, subject & grade-level filtering with Redis tag caching |
| `tests/Feature/DomainExceptionsAndEnumsTest.php` | Backed PHP 8.3 financial enums (`WalletTransactionType`, `PayoutStatus`) & typed domain exceptions |
| `tests/Feature/FinancialPrecisionAndEdgeCasesTest.php` | Integer halalas precision, promo rounding, idempotent references & `O(1)` ledger reconciliation |
| `tests/Feature/GenerateSessionSummaryJobTest.php` | Async AI session summary & quiz generation background job |
| `tests/Feature/ParentChildTest.php` | Parent sub-account management & spending permissions |
| `tests/Feature/PaymentSecurityTest.php` | Moyasar webhook HMAC verification, replay attack prevention & decimal precision |
| `tests/Feature/PayoutRequestTest.php` | Teacher payout request lifecycle |
| `tests/Feature/ProfileTest.php` | Teacher KYC profile update, verification reset & document uploads |
| `tests/Feature/ReviewTest.php` | Mandatory post-session review submission |
| `tests/Feature/SeoNoIndexHeadersTest.php` | Gateway & admin `noindex`, local `Cairo` font preload, `taj-a11y.js`, Nginx CSP & `/livewire/.*\.map$` fast `404` |
| `tests/Feature/SessionSummaryApiTest.php` | Session summary viewing, quiz submission & role permission checks |
| `tests/Feature/SupportChatApiTest.php` | AI Support Chat API validation, guest/authenticated context & rate limits |
| `tests/Feature/SupportTicketTest.php` | Support ticket creation & messaging |
| `tests/Feature/TeacherSlotTest.php` | Availability slot creation, update, deletion & soft-delete booking preservation |
| `tests/Feature/TransactionAfterCommitTest.php` | Post-commit side-effect isolation (`DB::afterCommit`) for broadcasts, notifications & cache invalidation |
| `tests/Feature/WalletServiceTest.php` | Wallet deposit, deduction, overdraft protection & transaction immutability |
| `tests/Unit/AgoraServiceTest.php` | Unit: Agora RTC, RTM & Screen token minting, role isolation & atomic Redis caching |
| `tests/Unit/BookingServiceUnitTest.php` | Unit: booking business rules & time-window validations |
| `tests/Unit/BroadcastEventsTest.php` | Unit: WebRTC & classroom broadcasting event payload contracts (Reverb/Pusher) |
| `tests/Unit/DatabaseReadWriteSplittingTest.php` | Unit: primary/replica database connection routing & sticky session transactions |
| `tests/Unit/OpenAIServiceTest.php` | Unit: OpenAI gpt-4o-mini client mock responses, token limits & fallbacks |
| `tests/Unit/PayoutServiceUnitTest.php` | Unit: payout calculation & commission split |
| `tests/Unit/RedisQueueResilienceTest.php` | Unit: Predis auto-reconnect, persistent read/write timeouts & queue retry backoff |
| `tests/Unit/ReviewServiceUnitTest.php` | Unit: review validation logic |
| `tests/Unit/SessionSummaryModelTest.php` | Unit: session summary Eloquent model relationships & cascading deletes |
| `tests/Unit/SupportKnowledgeBaseTest.php` | Unit: AI support prompt grounding, WhatsApp URI formatting & fake AI replies |
| `tests/Unit/TeacherKycSecurityTest.php` | Unit: KYC document path masking, private disk isolation & public leak prevention |
| `tests/Unit/WalletServiceUnitTest.php` | Unit: wallet transaction ledger & decimal balance calculations |
| `tests/Unit/WhiteboardServiceTest.php` | Unit: Netless room creation & token minting |

### Frontend — Jest + React Testing Library

The frontend test suite uses **Jest** with `jest-environment-jsdom` and **React Testing Library**.

```bash
# Inside the Docker container:
docker compose exec -T -e CI=true nextjs npm test -- --watchAll=false

# Or directly if Node.js is installed locally:
cd frontend
npm test -- --watchAll=false
```

**Current results:** `138 tests · 30 test suites` — all passing ✅

The suite covers:

| Test File | Area |
|---|---|
| `src/app/classroom/__tests__/ClassroomPage.test.tsx` | Classroom page access control, lobby preview, whiteboard polling & call view |
| `src/app/faq/__tests__/FAQPage.test.tsx` | FAQ page accordion accessibility, semantic structure & RTL rendering |
| `src/app/login/__tests__/LoginPage.test.tsx` | Login page validation, autofill attributes, reCAPTCHA & error states |
| `src/app/register/__tests__/RegisterHubPage.test.tsx` | RSC registration hub cards, links & semantic heading hierarchy |
| `src/components/auth/__tests__/RegistrationForm.test.tsx` | Unified SOLID registration form, synchronous validation & 422 taken-field login links |
| `src/components/classroom/__tests__/ClassroomControlDock.test.tsx` | Memoized floating classroom control dock, WCAG `aria-label`/`aria-pressed` states & role controls |
| `src/components/classroom/__tests__/Whiteboard.test.tsx` | Whiteboard SDK integration, follower mode & connection lifecycle |
| `src/components/classroom/agora/__tests__/RemotePlayer.test.tsx` | Agora remote video/audio track lifecycle & fallback avatar rendering |
| `src/components/dashboard/__tests__/SessionSummaryCard.test.tsx` | AI session summary card rendering, status badges & quiz modal triggers |
| `src/components/dashboard/__tests__/utils.test.tsx` | StatusBadge rendering across booking, payout, and transaction states |
| `src/components/dashboard/bookings/__tests__/ResponsiveBookingTable.test.tsx` | Responsive booking table across Student, Teacher, and Parent roles |
| `src/components/dashboard/financial/__tests__/WalletSummary.test.tsx` | Wallet summary component rendering & SAR balance formatting |
| `src/components/dashboard/wallet/__tests__/WalletSecondaryCards.test.tsx` | Recent transactions & Help Center sidebar cards across role contexts |
| `src/components/layout/__tests__/DecorativeBackground.test.tsx` | Zero-CLS ambient background layers & `aria-hidden` accessibility compliance |
| `src/components/layout/__tests__/MobileHeader.test.tsx` | Mobile header drawer toggle, WCAG labels & navigation accessibility |
| `src/components/layout/__tests__/ProfileDropdown.test.tsx` | User profile menu keyboard/ARIA semantics & sign-out flow |
| `src/components/layout/__tests__/Sidebar.test.tsx` | Dashboard sidebar role-aware links, active states & ARIA landmarks |
| `src/components/support/__tests__/DeferredSupportChat.test.tsx` | On-demand lazy loading of AI Support Chat widget to protect initial TBT |
| `src/components/support/__tests__/TajSupportChatWidget.test.tsx` | AI Support Chat widget, SSE fallback, XSS sanitization & dual escalation cards |
| `src/context/__tests__/AuthContext.test.tsx` | Auth state hydration, profile refresh & Echo disconnect on logout |
| `src/hooks/__tests__/useEcho.test.tsx` | Laravel Echo private channel subscription, live callback refs & cleanup lifecycle |
| `src/hooks/__tests__/useRecaptcha.test.tsx` | Google reCAPTCHA v3 execution hook & timeout fallback |
| `src/lib/__tests__/axios.test.ts` | Axios Bearer interceptor, 401 session cleanup & public route redirect guards |
| `src/lib/__tests__/chunkErrorRecovery.test.ts` | Stale Next.js chunk load recovery & bounded reload protection |
| `src/lib/__tests__/financialUtils.test.ts` | Transaction type normalization, UUID stripping & Arabic description translation |
| `src/lib/__tests__/formatters.test.ts` | Date, currency, and number formatting helpers |
| `src/lib/__tests__/queryKeys.test.ts` | Centralized TanStack Query key factory determinism & user isolation |
| `src/lib/__tests__/redirect.test.ts` | Open-redirect prevention & safe internal path validation |
| `src/lib/__tests__/tokenStorage.test.ts` | Auth token persistence (`localStorage` + `SameSite=Lax` cookie sync) |
| `src/lib/__tests__/validators.test.ts` | Synchronous auth field validators & 422 Laravel registration error parser |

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