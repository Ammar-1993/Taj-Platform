<?php

namespace App\Filament\Widgets;

use App\Filament\Resources\BookingResource;
use App\Filament\Resources\PayoutRequestResource;
use App\Filament\Resources\WalletResource;
use App\Models\Booking;
use App\Models\PayoutRequest;
use App\Models\Wallet;
use Filament\Widgets\StatsOverviewWidget as BaseWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;
use Illuminate\Support\Facades\Cache;

class FinancialOverview extends BaseWidget
{
    protected static ?int $sort = 3;

    protected ?string $placeholderHeight = '8.875rem';

    protected function getStats(): array
    {
        $financialData = Cache::remember('filament_financial_overview', now()->addMinutes(5), function (): array {
            return [
                'total_sales' => (float) Booking::where('status', 'completed')->sum('net_paid'),
                'total_wallets_balance' => (float) Wallet::sum('balance'),
                'pending_payouts' => (float) PayoutRequest::where('status', 'pending')->sum('amount'),
            ];
        });

        $totalSales = $financialData['total_sales'];
        $totalWalletsBalance = $financialData['total_wallets_balance'];
        $pendingPayouts = $financialData['pending_payouts'];

        return [
            Stat::make('إجمالي المبيعات', number_format($totalSales, 2).' SAR')
                ->description('إيرادات الحصص المكتملة')
                ->descriptionIcon('heroicon-m-arrow-trending-up')
                ->color('success')
                ->url(BookingResource::getUrl('index', ['tableFilters' => ['status' => ['value' => 'completed']]])),

            Stat::make('أرصدة المحافظ', number_format($totalWalletsBalance, 2).' SAR')
                ->description('إجمالي أرصدة المستخدمين')
                ->descriptionIcon('heroicon-m-wallet')
                ->color('info')
                ->url(WalletResource::getUrl('index')),

            Stat::make('طلبات السحب المعلقة', number_format($pendingPayouts, 2).' SAR')
                ->description($pendingPayouts > 0 ? 'بانتظار التحويل البنكي' : 'لا توجد مبالغ معلقة')
                ->descriptionIcon($pendingPayouts > 0 ? 'heroicon-m-clock' : 'heroicon-m-check-circle')
                ->color($pendingPayouts > 0 ? 'warning' : 'success')
                ->url(PayoutRequestResource::getUrl('index', ['tableFilters' => ['status' => ['value' => 'pending']]])),
        ];
    }
}
