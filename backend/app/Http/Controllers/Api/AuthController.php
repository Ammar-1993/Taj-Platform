<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\User;
use App\Notifications\PasswordChanged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    /**
     * تسجيل مستخدم جديد (بوابة الدخول الموحدة للجميع)
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data) {
            // 1. إنشاء المستخدم الأساسي
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => Hash::make($data['password']),
                'is_active' => true,
            ]);

            // 2. تعيين الصلاحية (teacher, student, parent)
            $user->assignRole($data['role']);

            // 3. إنشاء محفظة مالية فارغة فوراً
            $user->wallet()->create(['balance' => 0.00]);

            return $user;
        });

        // 4. توليد التوكن بعد نجاح المعاملة
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'تم إنشاء الحساب بنجاح! مرحباً بك في منصة تاج.',
            'data' => [
                'user' => $user->load('roles', 'wallet'),
                'token' => $token,
            ],
        ], 201);
    }

    /**
     * تسجيل الدخول المركزي
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
            ], 401);
        }

        // 🔒 عزل بوابات المصادقة (Portal Isolation):
        // حسابات الإدارة مخصصة حصرياً لبوابة الإدارة (Filament) ولا يُسمح لها باستخراج توكنات Sanctum العامة
        if ($user->hasRole('admin')) {
            $user->tokens()->delete();

            return response()->json([
                'status' => 'error',
                'message' => 'لا يُسمح بتسجيل دخول حسابات الإدارة عبر هذه البوابة. يرجى استخدام بوابة الإدارة المخصصة.',
            ], 403);
        }

        if (! $user->is_active) {
            return response()->json([
                'status' => 'error',
                'message' => 'تم إيقاف حسابك مؤقتاً. يرجى التواصل مع فريق الدعم.',
            ], 403);
        }

        // تحديث بيانات آخر تسجيل دخول
        $user->forceFill([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ])->save();

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'تم تسجيل الدخول بنجاح.',
            'data' => [
                'user' => $user->load(['roles', 'studentProfile', 'teacherProfile', 'wallet']),
                'token' => $token,
            ],
        ]);
    }

    /**
     * إرسال رابط إعادة تعيين كلمة المرور إلى البريد الإلكتروني.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        Password::sendResetLink($request->only('email'));

        // دائماً إرجاع رسالة نجاح موحدة لمنع استنتاج البريد الإلكتروني المسجل (Anti-Account Enumeration)
        return response()->json([
            'status' => 'success',
            'message' => 'إذا كان البريد الإلكتروني مسجلاً، فستصلك رسالة تحتوي على تعليمات إعادة تعيين كلمة المرور.',
        ]);
    }

    /**
     * إعادة تعيين كلمة المرور باستخدام الرمز المرسل عبر البريد.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                // 🔒 أمان الجلسات: إلغاء كافة التوكنات السابقة للمستخدم عند استعادة كلمة المرور
                $user->tokens()->delete();
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json([
                'status' => 'success',
                'message' => 'تم إعادة تعيين كلمة المرور بنجاح.',
            ])
            : response()->json([
                'status' => 'error',
                'message' => __($status),
            ], 400);
    }

    /**
     * جلب بيانات المستخدم الحالي
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'status' => 'success',
            'data' => $user->load(['roles', 'studentProfile', 'teacherProfile', 'wallet']),
        ]);
    }

    /**
     * تسجيل الخروج
     */
    public function logout(Request $request)
    {
        /** @var PersonalAccessToken $token */
        $token = $request->user()->currentAccessToken();

        if ($token) {
            $token->delete();
        }

        return response()->json(['message' => 'تم تسجيل الخروج بنجاح.']);
    }

    /**
     * تحديث بيانات المستخدم
     */
    public function updateUser(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $request->validate([
            'name' => 'sometimes|string|max:255',
            'current_password' => 'required_with:password|string',
            'password' => 'sometimes|string|min:8|confirmed',
            'bio' => 'sometimes|string|max:1000',
            'avatar' => 'sometimes|image|mimes:jpeg,png,jpg,webp|max:2048',
        ]);

        // تحديث الاسم إذا تم تقديمه
        if ($request->has('name')) {
            $user->name = $request->name;
        }

        // تحديث كلمة المرور إذا تم تقديمها
        if ($request->has('password')) {
            if (! Hash::check($request->current_password, $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'كلمة المرور الحالية غير صحيحة.',
                ], 400);
            }

            $user->password = Hash::make($request->password);

            // 🔒 أمان الجلسات: إلغاء كافة التوكنات على الأجهزة الأخرى والإبقاء على الجلسة الحالية
            $currentToken = $user->currentAccessToken();
            if ($currentToken) {
                $user->tokens()->where('id', '!=', $currentToken->id)->delete();
            }

            // إرسال إشعار بتغيير كلمة المرور
            Notification::send($user, new PasswordChanged);
        }

        // تحديث السيرة الذاتية إذا كان المستخدم معلماً
        if ($request->has('bio') && $user->hasRole('teacher')) {
            $user->teacherProfile()->update(['bio' => $request->bio]);
        }

        // حفظ الصورة الشخصية إذا تم رفعها
        if ($request->hasFile('avatar')) {
            $disk = config('filesystems.default', 'public');
            $path = $request->file('avatar')->store('avatars', $disk);
            $user->avatar_url = Storage::disk($disk)->url($path);
        }

        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'تم تحديث البيانات بنجاح.',
            'data' => $user->load(['roles', 'studentProfile', 'teacherProfile', 'wallet']),
        ]);
    }
}
