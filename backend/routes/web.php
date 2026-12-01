<?php

use App\Http\Controllers\Admin\TeacherKycDocumentController;
use App\Http\Controllers\FrontendLoginRedirectController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome');

// مسار تسجيل الدخول المسمى 'login' لمنع أخطاء RouteNotFoundException وتوجيه الزوار للواجهة الأمامية
Route::get('/login', FrontendLoginRedirectController::class)->name('login');

// 🔒 مسار آمن وخاص لمعاينة وتحميل مستندات التحقق للمعلمين (KYC Documents) للوحة الإدارة
Route::get('/admin/kyc-documents/{profile}/{type}', [TeacherKycDocumentController::class, 'show'])
    ->name('admin.teacher.kyc.document')
    ->middleware(['web']);
