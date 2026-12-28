# Taj Educational Platform — Backend API & Admin Panel (`backend/`)

Production-grade **Laravel 12** REST API (`PHP 8.3`), **Filament v3** Arabic RTL administrative governance panel, **Laravel Reverb** WebSockets server, and **Redis 7** queue/scheduler workers powering **منصة تاج التعليمية**.

## Key Architecture & Production Runtime

- **Runtime Image:** Multi-Stage **PHP 8.3 FPM Debian** (`docker/8.3/Dockerfile.prod` with cached `npm ci` + native binding verification for `lightningcss`/`oxide`/`rollup`/`esbuild`), tuned `OPcache` (`max_accelerated_files = 20000`, `realpath_cache_size = 4096K`, `JIT` disabled to reclaim `16 MB` on `384M` / `1 vCPU`), bounded FPM pool (`docker/8.3/zz-taj-fpm.conf`, `pm.max_children = 6`), shared Nginx security-headers snippet (`docker/8.3/nginx-security-headers.conf`), and fast Nginx `404` for `/livewire/.*\.map$`.
- **Persistent Private KYC Storage & S3/R2 Optimization:** Teacher KYC documents (`storage/app/private/kyc`) reside on an isolated private filesystem disk persisted across deployments via `taj_storage_data:/var/www/html/storage/app` (with cached document sizes `kyc_size:*`), while public user/admin avatars stream through **Cloudflare R2** with `fetchFileInformation(false)` / `checkFileExistence(false)` eliminating synchronous remote `HEAD` calls on Filament pages.
- **Sessions, Background Workers & Task Scheduler:**
  - **Redis Admin Sessions:** Production runs `SESSION_DRIVER=redis` (default `DB 0`, isolated from `CACHE_STORE=redis` on `DB 1`) to eliminate per-request MySQL session reads/writes.
  - `taj_queue_worker`: Drains Redis priority queues (`--queue=high,default,low`) for `ProvisionVirtualClassroom`, post-commit broadcasts/notifications, and OpenAI `gpt-4o-mini` session summaries/quizzes.
  - `taj_scheduler`: Dedicated container running `php artisan schedule:work` (`classrooms:close-abandoned` every 5 minutes).
- **Financial Ledger & Schema:** **21** migrations (`20` consolidated one-file-per-table baseline migrations + `8` `EXPLAIN`-backed admin portal indexes), SARGable date-range filtering, integer halalas (`int`) ledger arithmetic, pessimistic row locking (`lockForUpdate()`), `O(1)` SQL balance reconciliation, and centralized commission config (`config('taj.commission_rate', 0.20)`).

## Development & Verification Commands (Docker)

Run all commands from the repository root:

```bash
# Run migrations & seeders
docker compose exec -T laravel.test php artisan migrate --seed

# Run full PHPUnit suite (300 tests · 1,194 assertions across 44 test files)
docker compose exec -T laravel.test php artisan test

# Run Laravel Pint code style gate (221 PHP files)
docker compose exec -T laravel.test ./vendor/bin/pint --test

# Verify route & config cache compatibility
docker compose exec -T laravel.test php artisan route:cache \
  && docker compose exec -T laravel.test php artisan config:cache \
  && docker compose exec -T laravel.test php artisan optimize:clear
```

## Documentation & Contact

- **[Root Monorepo README](../README.md)**
- **[Full Technical Guide & Architecture Reference](../docs/TECHNICAL_GUIDE.md)**
- **Author:** Eng. Ammar Al-Najjar — [Portfolio](https://ammar1993.vercel.app) · [LinkedIn](https://www.linkedin.com/in/ammar1993/) · [GitHub](https://github.com/Ammar-1993) · [ammaralnggar@gmail.com](mailto:ammaralnggar@gmail.com)
