<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasIndex('bookings', 'idx_bookings_created_at')) {
                $table->index('created_at', 'idx_bookings_created_at');
            }

            if (! Schema::hasIndex('bookings', 'idx_bookings_booking_date')) {
                $table->index('booking_date', 'idx_bookings_booking_date');
            }
        });

        Schema::table('support_tickets', function (Blueprint $table): void {
            if (! Schema::hasIndex('support_tickets', 'idx_support_tickets_created_at')) {
                $table->index('created_at', 'idx_support_tickets_created_at');
            }

            if (! Schema::hasIndex('support_tickets', 'idx_support_tickets_status_created_at')) {
                $table->index(['status', 'created_at'], 'idx_support_tickets_status_created_at');
            }
        });

        Schema::table('payout_requests', function (Blueprint $table): void {
            if (! Schema::hasIndex('payout_requests', 'idx_payout_requests_status_created_at')) {
                $table->index(['status', 'created_at'], 'idx_payout_requests_status_created_at');
            }

            if (! Schema::hasIndex('payout_requests', 'idx_payout_requests_created_at')) {
                $table->index('created_at', 'idx_payout_requests_created_at');
            }
        });

        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasIndex('users', 'idx_users_created_at')) {
                $table->index('created_at', 'idx_users_created_at');
            }
        });

        Schema::table('wallets', function (Blueprint $table): void {
            if (! Schema::hasIndex('wallets', 'idx_wallets_balance')) {
                $table->index('balance', 'idx_wallets_balance');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('wallets', function (Blueprint $table): void {
            if (Schema::hasIndex('wallets', 'idx_wallets_balance')) {
                $table->dropIndex('idx_wallets_balance');
            }
        });

        Schema::table('users', function (Blueprint $table): void {
            if (Schema::hasIndex('users', 'idx_users_created_at')) {
                $table->dropIndex('idx_users_created_at');
            }
        });

        Schema::table('payout_requests', function (Blueprint $table): void {
            if (Schema::hasIndex('payout_requests', 'idx_payout_requests_created_at')) {
                $table->dropIndex('idx_payout_requests_created_at');
            }

            if (Schema::hasIndex('payout_requests', 'idx_payout_requests_status_created_at')) {
                $table->dropIndex('idx_payout_requests_status_created_at');
            }
        });

        Schema::table('support_tickets', function (Blueprint $table): void {
            if (Schema::hasIndex('support_tickets', 'idx_support_tickets_status_created_at')) {
                $table->dropIndex('idx_support_tickets_status_created_at');
            }

            if (Schema::hasIndex('support_tickets', 'idx_support_tickets_created_at')) {
                $table->dropIndex('idx_support_tickets_created_at');
            }
        });

        Schema::table('bookings', function (Blueprint $table): void {
            if (Schema::hasIndex('bookings', 'idx_bookings_booking_date')) {
                $table->dropIndex('idx_bookings_booking_date');
            }

            if (Schema::hasIndex('bookings', 'idx_bookings_created_at')) {
                $table->dropIndex('idx_bookings_created_at');
            }
        });
    }
};
