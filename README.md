<div align="center">
  <a href="https://api.taj-edu.online/" target="_blank" title="Taj Educational Platform">
    <img src="https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/1f451.svg" alt="Taj Platform Logo" width="110" height="80" />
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
| **Frontend Web App** | Next.js 15.3 (App Router), React 19.3, TypeScript 5, Tailwind CSS, TanStack Query |
| **Data & Real-Time** | MySQL 8.0, Redis 7 (Tagged Cache + Queues), Laravel Reverb (WebSockets) |
| **Virtual Classroom** | Agora RTC / RTM (direct browser-to-cloud media), Netless Interactive Whiteboard |
| **Payments, AI & Ops** | Moyasar Payment Gateway, OpenAI `gpt-4o-mini` (Support & Session Summaries), Cloudflare R2, Sentry APM |

---

## 🏗️ System Architecture

The platform operates on a high-performance decoupled monorepo architecture engineered for sub-second page loads, real-time media isolation, and financial integrity:

1. **ISR & Edge-Cached Presentation Layer**: Next.js 15.3 App Router & React 19.3 on Vercel combines **React Server Components (RSC)** with multi-tier **ISR & Edge CDN caching** (`300s–3600s` with on-demand `revalidateTag` / `revalidatePath` invalidation) for instant catalog rendering and dynamic OpenGraph SEO, alongside rich client-side state (TanStack Query) for authenticated interactive workflows.
2. **Direct-to-Cloud Real-Time Media (Zero Server Load)**: The virtual classroom (adaptive HD video, isolated screen sharing, and interactive Netless whiteboard) connects **directly, browser-to-cloud**, via Agora SD-RTN and Netless CDN — keeping the backend API 100% free of heavy media traffic and CPU load.
3. **Async Queue & Classroom Pre-Provisioning**: A background Redis queue worker (`ProvisionVirtualClassroom` on the `high` queue) pre-provisions Netless whiteboard rooms/tokens via REST API and locally pre-signs Agora RTC/RTM tokens into Redis ahead of time (with synchronous fallback in `ClassroomController`), ensuring `< 1ms` instantaneous cold-join cache hits.
4. **ACID Financial Ledger & Synchronous Escrow Economy**: MySQL 8.0 executes overdraft-proof wallet transactions, bookings, escrow releases (80% teacher / 20% platform split), refunds, and payout freezes **synchronously inside atomic transactions** with pessimistic row locks (`lockForUpdate()`) and composite indexing (`idx_bookings_booked_by_status_date`).
5. **Zero-Egress Cloud Storage & Isolated Local KYC Privacy**: Cloudflare R2 Object Storage (via S3-compatible API & `league/flysystem-aws-s3-v3`) stores and streams public user profile avatars directly to browsers through Cloudflare's global edge CDN with zero egress fees. Meanwhile, sensitive teacher KYC credentials (national ID & degrees) never leave the backend server boundary — they reside on an isolated local private disk (`kyc` / `storage/app/private/kyc`) with attribute serialization masking (`$hidden`), fail-closed ephemeral HMAC-signed URLs, and zero direct web exposure.
6. **Administrative Governance & Operations**: A fully localized FilamentPHP v3 dashboard empowers platform administrators with dynamic avatar customization, teacher KYC audits (national ID & degrees), dispute adjudication, abandoned booking resolution, and automated bank payout reconciliation.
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
    subgraph BackendTier ["3. Taj Docker Backend Ecosystem (taj-net + shared_db_network)"]
        direction TB
        API["⚙️ Laravel 12 REST API & Filament v3 Admin"]
        Reverb["⚡ Laravel Reverb (WebSockets Server)"]
        MySQL[("🐬 MySQL 8.0 (ACID Escrow Ledger)")]
        KYCDisk[("🔒 Private KYC Disk (app/private/kyc)")]
        Redis[("⚡ Redis 7 (Tagged Cache & Job Queue)")]
        Worker["🔄 Queue Worker (Token Pre-Provisioning & Async Jobs)"]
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
    class Worker worker;
    class Moyasar,R2,Security cloud;
    class OpenAI ai;
```

### 📋 Architecture & Data Flow Key

| Layer / Tier | Primary Technologies | Architectural Role & Implementation Details |
| :--- | :--- | :--- |
| **0. External Actors & Roles** | RBAC (Student, Teacher, Parent, Admin) | Distinct personas partitioned by Spatie RBAC, accessing tailored functional portals and localized Arabic RTL interfaces. |
| **1. Presentation & API Gateway Tier** | Next.js 15.3 App Router (React 19.3) & Laravel 12 API / Filament v3 / Laravel Reverb | App Router React Server Components (RSC) with ISR & Vercel Edge CDN caching (`300s–3600s` + on-demand tag/path revalidation) on the frontend; REST API v1 with Sanctum Bearer tokens and administrative KYC/dispute dashboard on the backend (`taj_admin_web`), paired with native Laravel Reverb WebSockets (`taj_reverb` / port 8080) for instant event push (bookings, wallets, classroom presence). |
| **2. Asynchronous Queue & Background Worker Tier** | Laravel Queue Worker (`taj_queue_worker` / Redis) | Dedicated background CLI daemon draining priority queues (`--queue=high,default,low`): executing `ProvisionVirtualClassroom` (`high`) to pre-provision Netless whiteboard rooms/tokens and locally pre-sign Agora RTC/RTM tokens into Redis, dispatching post-commit `ShouldBroadcast` WebSocket events to Reverb and transactional notifications (`default`), and generating AI session summaries and quizzes (`low`) via OpenAI. |
| **3. Distributed State, Caching & Database Tier** | MySQL 8.0 (`mysql` / `shared_db_network`) & Redis 7 (`taj_redis`) | InnoDB ACID financial ledger executing synchronous bookings, 80/20 escrow settlements, refunds, and payout freezes with Read/Write connection splitting (`sticky: true`), composite indexing (`idx_bookings_booked_by_status_date`), and pessimistic row locking (`lockForUpdate()`), paired with tagged Redis caching (`Cache::tags()`), AOF disk persistence (`appendfsync everysec`), and eviction-proof queues via `volatile-lru`. |
| **Cloud Object Storage & Local KYC Isolation** | Cloudflare R2 (`league/flysystem-aws-s3-v3`) & Private Local KYC Disk | S3-compatible Cloudflare R2 bucket receiving avatar uploads from the API and streaming public avatars directly to browsers via Edge CDN with zero egress fees, while sensitive teacher KYC credentials (national IDs & degrees) remain strictly inside the backend boundary on an isolated local private disk (`storage/app/private/kyc`) served only via fail-closed ephemeral HMAC-signed URLs. |
| **Real-Time Media Cloud (Zero Server Load)** | Agora SD-RTN (RTC/RTM) & Netless Cloud | **Direct browser-to-cloud streams**: Real-time 720p/120p simulcast video, independent screen sharing channel (`UID + 1_000_000_000`), WebSocket signaling, and collaborative vector whiteboard canvas (with rooms & tokens provisioned via Netless REST API v5). |
| **Cloud SaaS & Security Integrations** | Moyasar + Google reCAPTCHA v3 + Sentry + OpenAI | Saudi-compliant hosted checkout & payment escrow with HMAC-SHA256 signed webhooks, Google reCAPTCHA v3 bot protection, full-stack Sentry APM with first-party `/monitoring` tunneling and automated production source maps, and OpenAI `gpt-4o-mini` for 24/7 SSE-streamed grounded support chat, post-lesson summaries, and auto-graded quizzes. |

---

## Key Engineering Highlights

- **Atomic Halalas Financial Ledger & 80/20 Escrow Split:** All wallet debits, promo discounts, refunds, and teacher payouts compute in integer halalas (`int`) to eliminate floating-point drift. Every transaction is append-only/immutable (`WalletTransaction`) with deterministic `provider_reference` keys (`booking_payment:{id}`, `booking_earnings:{id}`, `booking_refund:{id}`, `payout_freeze:{id}`, `payout_refund:{id}`) and a single-query `O(1)` SQL ledger reconciliation (`SUM(ROUND(amount * 100))`).
- **Pessimistic Row Locking & Concurrency Invariants:** Critical financial and scheduling paths (`BookingService`, `WalletService`, `PayoutService`, `TeacherSlotController`) serialize mutations with `lockForUpdate()` inside `DB::transaction()` to prevent double-bookings, overlapping slots, and balance overdrafts.
- **Idempotent Moyasar Webhooks:** Payment webhooks enforce HMAC-SHA256 / secret-token verification, re-query Moyasar's API (`15s` timeout) as the single source of truth, and guarantee once-only crediting via a database unique constraint on `provider_reference`.
- **Resilient Post-Commit Side-Effect Isolation (`DB::afterCommit`):** Notifications, WebSocket broadcasts (`BookingCreated`, `WalletUpdated`), virtual classroom pre-provisioning (`ProvisionVirtualClassroom`), and Redis cache-tag invalidations run strictly after transaction commit with per-action error isolation so transient infrastructure blips never fail committed financial writes.
- **Typed Domain Enums & Clean Exception Boundaries:** PHP 8.3 backed enums (`WalletTransactionType`, `PayoutStatus`) and typed `DomainException` subclasses separate predictable `400/403` domain responses from unexpected `500` infrastructure errors captured by Sentry.
- **Strict MySQL 8 CI/CD Quality Gates:** GitHub Actions runs **Laravel Pint**, **`route:cache` & `config:cache`** verification, fast SQLite Unit tests, and the full **MySQL 8.0** integration suite (`275+` tests / `1,000+` assertions) as blocking gates prior to production VPS deployment.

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
# Full PHPUnit test suite (Unit + Feature)
docker compose exec laravel.test php artisan test

# Verify route & config caching compatibility
docker compose exec laravel.test php artisan route:cache \
  && docker compose exec laravel.test php artisan config:cache \
  && docker compose exec laravel.test php artisan optimize:clear

# Code style check (Laravel Pint)
docker compose exec laravel.test ./vendor/bin/pint --test
```

### Local Endpoints

- **Frontend (Next.js 15.3):** `http://localhost:3000`
- **Backend API (Laravel 12):** `http://localhost:8000/api/v1`
- **Admin Panel (Filament v3):** `http://localhost:8000/admin`

---

## Documentation

- **[Full Technical Guide, Architecture Diagrams & Benchmarks](docs/TECHNICAL_GUIDE.md)** — Deep-dive system architecture, role sequence diagrams, performance benchmarks, API specs, and release notes.
- **[Sentry APM & Error Tracking Setup](SENTRY_SETUP.md)** — Backend & Frontend Sentry configuration and monitoring guide.

---

## 👤 Author

<div align="center">
  <p>Architected & Engineered with ❤️ by <b>Eng. Ammar Al-Najjar (م. عمار النجار)</b></p>

  <p>
    <a href="https://ammar1993.vercel.app/">
      <img src="https://img.shields.io/badge/Visit_My_Portfolio-3E7FFF?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Portfolio">
    </a>
    <a href="https://www.linkedin.com/in/ammar1993/">
      <img src="https://img.shields.io/badge/Connect_on_LinkedIn-0A66C2?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmZmZmZiI%2BPHBhdGggZD0iTTE5IDNhMiAyIDAgMCAxIDIgMnYxNGEyIDIgMCAwIDEtMiAySDVhMiAyIDAgMCAxLTItMlY1YTIgMiAwIDAgMSAyLTJoMTRtLS41IDE1LjV2LTUuM2EzLjI2IDMuMjYgMCAwIDAtMy4yNi0zLjI2Yy0uODUgMC0xLjg0LjUyLTIuMjggMS4zdi0xLjExaC0yLjc5djguMzdoMi43OXYtNC45M2MwLS43Ny42Mi0xLjQgMS4zOS0xLjRhMS40IDEuNCAwIDAgMSAxLjQgMS40djQuOTNoMi43NU02Ljg4IDguNTZhMS42OCAxLjY4IDAgMCAwIDEuNjgtMS42OGMwLS45My0uNzUtMS42OS0xLjY4LTEuNjlhMS42OSAxLjY5IDAgMCAwLTEuNjkgMS42OWMwIC45My43NiAxLjY4IDEuNjkgMS42OG0xLjM5IDkuOTR2LTguMzdINS41djguMzdoMi43N3oiLz48L3N2Zz4%3D&logoColor=white" alt="LinkedIn">
    </a>
    <a href="https://wa.me/967714294340">
      <img src="https://img.shields.io/badge/Call_me_on_WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp">
    </a>
    <a href="mailto:ammaralnggar@gmail.com">
      <img src="https://img.shields.io/badge/Call_me_on_Email-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email">
    </a>
  </p>
  <div align="center">
    <sub>All rights reserved © 2026 Engineer Ammar Al-Najjar</sub>
  </div>
</div>
