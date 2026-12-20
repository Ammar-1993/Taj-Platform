<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ClassroomController;
use App\Http\Controllers\Api\DiscoveryController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ParentController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PayoutRequestController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\SessionSummaryController;
use App\Http\Controllers\Api\SupportChatController;
use App\Http\Controllers\Api\SupportTicketController;
use App\Http\Controllers\Api\TeacherSlotController;
use App\Http\Controllers\Api\WalletController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes (Version 1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // ==========================================
    // مسارات غير محمية (Public Routes)
    // ==========================================

    // 1. المصادقة (Auth)
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:6,1');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:6,1');

        // تقييد محاولات تسجيل الدخول الفاشلة عبر المحدد المخصص throttle:login
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
    });

    // 2. التصفح والاكتشاف (Discovery)
    Route::prefix('discovery')->group(function () {
        Route::get('/subjects', [DiscoveryController::class, 'subjects']);
        Route::get('/grade-levels', [DiscoveryController::class, 'gradeLevels']);
        Route::get('/teachers', [DiscoveryController::class, 'teachers']);
        Route::get('/teachers/{id}/slots', [DiscoveryController::class, 'teacherSlots']);
        Route::get('/teachers/{id}/reviews', [DiscoveryController::class, 'teacherReviews']);
    });

    // 3. مسارات عامة أخرى
    Route::post('/webhooks/payment', [PaymentController::class, 'webhook']);

    // 4. مساعد تاج الذكي للدعم الفني (Taj AI Support Assistant)
    Route::post('/support/chat', [SupportChatController::class, 'chat'])
        ->middleware('throttle:15,1');

    // ==========================================
    // مسارات محمية (Protected Routes) - تتطلب Sanctum Token وحساب مستخدم بوابة نشط (غير إداري)
    // ==========================================
    Route::middleware(['auth:sanctum', 'active', 'portal'])->group(function () {

        // 1. المصادقة والجلسة (Auth Session)
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::put('/auth/me', [AuthController::class, 'updateUser']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // 2. الملفات الشخصية (Profiles)
        Route::post('/profile/student', [ProfileController::class, 'completeStudentProfile']);
        Route::get('/profile/teacher', [ProfileController::class, 'getTeacherProfile']);
        Route::post('/profile/teacher', [ProfileController::class, 'completeTeacherProfile']);

        // 3. المحفظة والمالية (Wallet & Payouts)
        Route::get('/wallet', [WalletController::class, 'index']);
        Route::get('/wallet/payouts', [PayoutRequestController::class, 'index']);
        Route::post('/wallet/payouts', [PayoutRequestController::class, 'store'])
            ->middleware('throttle:payouts');
        Route::post('/payments/create', [PaymentController::class, 'create'])
            ->middleware('throttle:payments');
        Route::post('/payments/verify', [PaymentController::class, 'verify'])
            ->middleware('throttle:payments');

        // 4. الحجوزات والحصص (Bookings)
        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings', [BookingController::class, 'store'])
            ->middleware('throttle:bookings');
        Route::get('/bookings/{id}/classroom', [ClassroomController::class, 'getAccessDetails'])
            ->middleware('throttle:10,1');
        Route::get('/bookings/{id}/classroom/whiteboard-status', [ClassroomController::class, 'getWhiteboardStatus']);
        Route::post('/bookings/{id}/classroom/whiteboard-token', [ClassroomController::class, 'refreshWhiteboardToken']);
        Route::post('/bookings/{id}/heartbeat', [ClassroomController::class, 'heartbeat'])
            ->middleware('throttle:12,1');

        Route::get('/bookings/{id}/refresh-token', [ClassroomController::class, 'refreshToken']);
        Route::patch('/bookings/{id}/complete', [BookingController::class, 'complete'])
            ->middleware('throttle:bookings');
        Route::patch('/bookings/{id}/cancel', [BookingController::class, 'cancel'])
            ->middleware('throttle:bookings');

        // 4.1 ملخصات الجلسات والاختبارات الذكية (AI Session Summaries & Quizzes)
        Route::get('/bookings/{id}/summary', [SessionSummaryController::class, 'show']);
        Route::post('/bookings/{id}/summary/generate', [SessionSummaryController::class, 'generate'])
            ->middleware('throttle:5,1');
        Route::post('/bookings/{id}/quiz/submit', [SessionSummaryController::class, 'submitQuiz'])
            ->middleware('throttle:10,1');

        // 5. التقييمات (Reviews)
        Route::post('/reviews', [ReviewController::class, 'store']);

        // 6. إدارة جدول المعلم (Teacher Slots)
        Route::get('/teacher/slots', [TeacherSlotController::class, 'index']);
        Route::post('/teacher/slots', [TeacherSlotController::class, 'store']);
        Route::delete('/teacher/slots/{id}', [TeacherSlotController::class, 'destroy']);

        // 7. إدارة الأبناء لولي الأمر (Parent Management)
        Route::get('/parent/children', [ParentController::class, 'getChildren']);
        Route::post('/parent/children', [ParentController::class, 'storeChild']);
        Route::put('/parent/children/{id}', [ParentController::class, 'updateChild']);
        Route::patch('/parent/children/{id}/toggle-permission', [ParentController::class, 'toggleBookingPermission']);
        Route::get('/parent/dashboard', [ParentController::class, 'getDashboardData']);

        // 8. الإشعارات (Notifications)
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);

        // 9. الدعم الفني (Support Tickets)
        Route::post('/support-tickets', [SupportTicketController::class, 'store']);
        Route::get('/support-tickets', [SupportTicketController::class, 'index']);

    }); // نهاية مجموعة auth:sanctum

}); // نهاية مجموعة v1
