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

## Overview & Live Architecture

**Taj Platform** connects students and parents across the MENA region with KYC-verified teachers for live, browser-based 1-on-1 lessons. It combines a decoupled **Next.js 15.3** (App Router) storefront and dashboard with a **Laravel 12** REST API, **Filament v3** admin governance panel, **Laravel Reverb** WebSockets, direct-to-cloud **Agora RTC/RTM + Netless Whiteboard** virtual classrooms, and an escrow-backed **Moyasar** wallet ledger.

| Layer | Technologies |
| :--- | :--- |
| **Backend API & Admin** | PHP 8.3, Laravel 12, Laravel Sanctum, Spatie Permission, Filament v3 |
| **Frontend Web App** | Next.js 15.3 (App Router), React 19.3, TypeScript 5, Tailwind CSS, TanStack Query |
| **Data & Real-Time** | MySQL 8.0, Redis 7 (Tagged Cache + Queues), Laravel Reverb (WebSockets) |
| **Virtual Classroom** | Agora RTC / RTM (direct browser-to-cloud media), Netless Interactive Whiteboard |
| **Payments, AI & Ops** | Moyasar Payment Gateway, OpenAI `gpt-4o-mini` (Support & Session Summaries), Cloudflare R2, Sentry APM |

---

## Key Engineering Highlights

- **Atomic Halalas Financial Ledger & 80/20 Escrow Split:** All wallet debits, promo discounts, refunds, and teacher payouts compute in integer halalas (`int`) to eliminate floating-point drift. Every transaction is append-only/immutable (`WalletTransaction`) with deterministic `provider_reference` keys (`booking_payment:{id}`, `booking_earnings:{id}`, `booking_refund:{id}`, `payout_freeze:{id}`, `payout_refund:{id}`) and a single-query `O(1)` SQL ledger reconciliation (`SUM(ROUND(amount * 100))`).
- **Pessimistic Row Locking & Concurrency Invariants:** Critical financial and scheduling paths (`BookingService`, `WalletService`, `PayoutService`, `TeacherSlotController`) serialize mutations with `lockForUpdate()` inside `DB::transaction()` to prevent double-bookings, overlapping slots, and balance overdrafts.
- **Idempotent Moyasar Webhooks:** Payment webhooks enforce HMAC-SHA256 / secret-token verification, re-query Moyasar's API (`15s` timeout) as the single source of truth, and guarantee once-only crediting via a database unique constraint on `provider_reference`.
- **Resilient Post-Commit Side-Effect Isolation (`DB::afterCommit`):** Notifications, WebSocket broadcasts (`BookingCreated`, `WalletUpdated`), virtual classroom pre-provisioning (`ProvisionVirtualClassroom`), and Redis cache-tag invalidations run strictly after transaction commit with per-action error isolation so transient infrastructure blips never fail committed financial writes.
- **Typed Domain Enums & Clean Exception Boundaries:** PHP 8.3 backed enums (`WalletTransactionType`, `PayoutStatus`) and typed `DomainException` subclasses separate predictable `400/403` domain responses from unexpected `500` infrastructure errors captured by Sentry.
- **Strict MySQL 8 CI/CD Quality Gates:** GitHub Actions runs **Laravel Pint**, **`route:cache` & `config:cache`** verification, fast SQLite Unit tests, and the full **MySQL 8.0** integration suite (`276` tests / `997` assertions) as blocking gates prior to production VPS deployment.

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
