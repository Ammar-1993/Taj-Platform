<?php

namespace App\Filament\Resources;

use App\Enums\PayoutStatus;
use App\Filament\Resources\PayoutRequestResource\Pages;
use App\Models\PayoutRequest;
use App\Services\PayoutService;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Form;
use Filament\Infolists;
use Filament\Infolists\Infolist;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Support\Enums\FontFamily;
use Filament\Tables;
use Filament\Tables\Actions\Action;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Collection;

class PayoutRequestResource extends Resource
{
    protected static ?string $model = PayoutRequest::class;

    protected static ?string $navigationIcon = 'heroicon-o-banknotes';

    protected static ?string $modelLabel = 'طلب سحب';

    protected static ?string $pluralModelLabel = 'طلبات السحب';

    protected static ?string $navigationGroup = 'العمليات والمالية';

    protected static ?int $navigationSort = 2;

    public static function canCreate(): bool
    {
        return false;
    }

    public static function form(Form $form): Form
    {
        return $form->schema([]);
    }

    public static function infolist(Infolist $infolist): Infolist
    {
        return $infolist
            ->schema([
                Infolists\Components\Section::make('بيانات طلب السحب والحساب البنكي')
                    ->schema([
                        Infolists\Components\TextEntry::make('user.name')
                            ->label('المعلم (طالب السحب)')
                            ->weight('bold'),

                        Infolists\Components\TextEntry::make('amount')
                            ->label('المبلغ المطلوب')
                            ->formatStateUsing(fn ($state) => number_format((float) $state, 2).' SAR')
                            ->badge()
                            ->color('success'),

                        Infolists\Components\TextEntry::make('bank_name')
                            ->label('البنك')
                            ->weight('medium'),

                        Infolists\Components\TextEntry::make('iban')
                            ->label('الآيبان (IBAN)')
                            ->copyable()
                            ->copyMessage('تم النسخ بنجاح!')
                            ->fontFamily(FontFamily::Mono)
                            ->columnSpanFull(),

                        Infolists\Components\TextEntry::make('status')
                            ->label('الحالة')
                            ->badge()
                            ->color(fn (string $state): string => match ($state) {
                                PayoutStatus::PENDING->value => 'warning',
                                PayoutStatus::APPROVED->value => 'info',
                                PayoutStatus::TRANSFERRED->value => 'success',
                                PayoutStatus::REJECTED->value => 'danger',
                                default => 'gray',
                            })
                            ->formatStateUsing(fn (string $state): string => PayoutStatus::tryFrom($state)?->label() ?? $state),

                        Infolists\Components\TextEntry::make('created_at')
                            ->label('تاريخ الطلب')
                            ->dateTime('Y-m-d h:i A'),

                        Infolists\Components\TextEntry::make('admin_notes')
                            ->label('ملاحظات الإدارة / سبب الرفض')
                            ->color('danger')
                            ->columnSpanFull()
                            ->visible(fn (PayoutRequest $record): bool => filled($record->admin_notes)),
                    ])->columns(['sm' => 1, 'md' => 2]),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('user.name')
                    ->label('المعلم (طالب السحب)')
                    ->searchable()
                    ->weight('bold'),

                Tables\Columns\TextColumn::make('amount')
                    ->label('المبلغ المطلوب')
                    ->formatStateUsing(fn ($state) => number_format((float) $state, 2).' SAR')
                    ->sortable()
                    ->badge()
                    ->color('success'),

                Tables\Columns\TextColumn::make('bank_name')
                    ->label('البنك')
                    ->visibleFrom('md')
                    ->toggleable(),

                // مخفي افتراضياً لتجنب شريط التمرير الأفقي
                Tables\Columns\TextColumn::make('iban')
                    ->label('الآيبان (IBAN)')
                    ->copyable()
                    ->copyMessage('تم النسخ بنجاح!')
                    ->toggleable(isToggledHiddenByDefault: true),

                Tables\Columns\TextColumn::make('status')
                    ->label('الحالة')
                    ->badge()
                    ->color(fn (string $state): string => match ($state) {
                        PayoutStatus::PENDING->value => 'warning',
                        PayoutStatus::APPROVED->value => 'info',
                        PayoutStatus::TRANSFERRED->value => 'success',
                        PayoutStatus::REJECTED->value => 'danger',
                        default => 'gray',
                    })
                    ->formatStateUsing(fn (string $state): string => PayoutStatus::tryFrom($state)?->label() ?? $state),

                Tables\Columns\TextColumn::make('created_at')
                    ->label('تاريخ الطلب')
                    ->since() // عرض "منذ يومين" بدلاً من تاريخ طويل
                    ->sortable()
                    ->visibleFrom('md')
                    ->toggleable(),
            ])
            ->filters([
                Tables\Filters\SelectFilter::make('status')
                    ->label('الحالة')
                    ->options([
                        PayoutStatus::PENDING->value => PayoutStatus::PENDING->label(),
                        PayoutStatus::APPROVED->value => PayoutStatus::APPROVED->label(),
                        PayoutStatus::TRANSFERRED->value => PayoutStatus::TRANSFERRED->label(),
                        PayoutStatus::REJECTED->value => PayoutStatus::REJECTED->label(),
                    ]),
            ])
            ->actions([
                Tables\Actions\ActionGroup::make([
                    Tables\Actions\ViewAction::make()
                        ->label('تفاصيل الطلب')
                        ->modalHeading('تفاصيل طلب السحب البنكي')
                        ->modalWidth('xl'),

                    // 1. زر الاعتماد (موافقة مبدئية)
                    Action::make('approve')
                        ->label('اعتماد')
                        ->icon('heroicon-o-check-circle')
                        ->color('info')
                        ->requiresConfirmation()
                        ->visible(fn (PayoutRequest $record): bool => $record->status === PayoutStatus::PENDING->value)
                        ->action(function (PayoutRequest $record) {
                            try {
                                app(PayoutService::class)->approvePayout($record);

                                Notification::make()
                                    ->title('تم اعتماد الطلب بنجاح')
                                    ->body("تم اعتماد طلب السحب بمبلغ {$record->amount} ريال وسوف يتم تحويله قريباً.")
                                    ->success()
                                    ->send();
                            } catch (\Throwable $e) {
                                Notification::make()
                                    ->title('تعذر اعتماد الطلب')
                                    ->body($e->getMessage())
                                    ->danger()
                                    ->send();
                            }
                        }),

                    // 2. زر تم التحويل (إغلاق الطلب وإرسال إشعار)
                    Action::make('transfer')
                        ->label('تم التحويل البنكي')
                        ->icon('heroicon-o-currency-dollar')
                        ->color('success')
                        ->requiresConfirmation()
                        ->modalHeading('تأكيد التحويل البنكي')
                        ->modalDescription('هل قمت بتحويل المبلغ فعلياً لحساب المعلم؟ سيتم إغلاق الطلب وإرسال إشعار للمعلم.')
                        ->visible(fn (PayoutRequest $record): bool => $record->status === PayoutStatus::APPROVED->value)
                        ->action(function (PayoutRequest $record) {
                            try {
                                app(PayoutService::class)->markAsTransferred($record);

                                Notification::make()
                                    ->title('تم إغلاق الطلب بنجاح')
                                    ->body('تم تأكيد التحويل وإرسال إشعار للمعلم.')
                                    ->success()
                                    ->send();
                            } catch (\Throwable $e) {
                                Notification::make()
                                    ->title('تعذر إتمام العملية')
                                    ->body($e->getMessage())
                                    ->danger()
                                    ->send();
                            }
                        }),

                    // 3. زر الرفض (وإرجاع المال الفعلي)
                    Action::make('reject')
                        ->label('رفض وإرجاع الرصيد')
                        ->icon('heroicon-o-x-circle')
                        ->color('danger')
                        ->requiresConfirmation()
                        ->form([
                            Textarea::make('admin_notes')
                                ->label('سبب الرفض (سيظهر للمعلم)')
                                ->required(),
                        ])
                        ->visible(fn (PayoutRequest $record): bool => $record->status === PayoutStatus::PENDING->value)
                        ->action(function (PayoutRequest $record, array $data) {
                            try {
                                app(PayoutService::class)->rejectPayout($record, $data['admin_notes']);

                                Notification::make()
                                    ->title('تم الرفض بنجاح')
                                    ->body('تم إرجاع المبلغ إلى محفظة المعلم بشكل آمن وغير قابل للتكرار.')
                                    ->success()
                                    ->send();
                            } catch (\Throwable $e) {
                                Notification::make()
                                    ->title('تعذر رفض الطلب')
                                    ->body($e->getMessage())
                                    ->danger()
                                    ->send();
                            }
                        }),
                ])->icon('heroicon-m-ellipsis-vertical')->extraAttributes(['aria-label' => 'الإجراءات']),
            ])
            ->bulkActions([
                Tables\Actions\BulkActionGroup::make([
                    // 4. الإجراء الجماعي للمحاسبين (تحويل مجموعة طلبات دفعة واحدة)
                    Tables\Actions\BulkAction::make('markAsTransferredBulk')
                        ->label('تحديد كـ "تم التحويل"')
                        ->icon('heroicon-o-currency-dollar')
                        ->color('success')
                        ->requiresConfirmation()
                        ->modalHeading('تأكيد التحويل الجماعي')
                        ->modalDescription('سيتم تحويل حالة جميع الطلبات (المعتمدة) المحددة إلى "تم التحويل" وسيتم إرسال إشعار لكل معلم. هل أنت متأكد؟')
                        ->action(function (Collection $records) {
                            $service = app(PayoutService::class);
                            $processedCount = 0;
                            foreach ($records as $record) {
                                if ($record->status === PayoutStatus::APPROVED->value) {
                                    try {
                                        $service->markAsTransferred($record);
                                        $processedCount++;
                                    } catch (\Throwable) {
                                        // Skip already transferred or concurrently modified
                                    }
                                }
                            }

                            Notification::make()
                                ->title('تمت العملية بنجاح!')
                                ->body("تم إغلاق {$processedCount} طلبات وإشعار أصحابها.")
                                ->success()
                                ->send();
                        })
                        ->deselectRecordsAfterCompletion(),
                ]),
            ]);
    }

    public static function getRelations(): array
    {
        return [];
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListPayoutRequests::route('/'),
        ];
    }
}
