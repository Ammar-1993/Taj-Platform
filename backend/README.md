# Taj Educational Platform — Backend API & Admin Panel (`backend/`)

Production-grade **Laravel 12** REST API (`PHP 8.3`), **Filament v3** Arabic RTL administrative governance panel, **Laravel Reverb** WebSockets server, and **Redis 7** queue/scheduler workers powering **منصة تاج التعليمية**.

## Key Architecture & Production Runtime

- **Runtime Image:** Multi-Stage **PHP 8.3 FPM Debian** (`docker/8.3/Dockerfile.prod`) with bounded FPM pool (`docker/8.3/zz-taj-fpm.conf`, `pm.max_children = 6`) and shared Nginx security-headers snippet (`docker/8.3/nginx-security-headers.conf` enforcing modern OWASP CSP/HSTS headers).
- **Persistent Private KYC Storage:** Teacher KYC documents (`storage/app/private/kyc`) reside on an isolated private filesystem disk persisted across deployments via the `taj_storage_data:/var/www/html/storage/app` Named Docker Volume, while public user/admin avatars stream through **Cloudflare R2**.
- **Background Workers & Task Scheduler:**
  - `taj_queue_worker`: Drains Redis priority queues (`--queue=high,default,low`) for `ProvisionVirtualClassroom`, post-commit broadcasts/notifications, and OpenAI `gpt-4o-mini` session summaries/quizzes.
  - `taj_scheduler`: Dedicated container running `php artisan schedule:work` (`classrooms:close-abandoned` every 5 minutes).
- **Financial Ledger & Schema:** **20** consolidated one-file-per-table baseline migrations, integer halalas (`int`) ledger arithmetic, pessimistic row locking (`lockForUpdate()`), `O(1)` SQL balance reconciliation, and centralized commission config (`config('taj.commission_rate', 0.20)`).

## Development & Verification Commands (Docker)

Run all commands from the repository root:

```bash
# Run migrations & seeders
docker compose exec -T laravel.test php artisan migrate --seed

# Run full PHPUnit suite (280 tests · 1,035 assertions across 39 test files)
docker compose exec -T laravel.test php artisan test

# Run Laravel Pint code style gate (214 PHP files)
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
