<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\TeacherSlot;
use App\Models\User;
use App\Support\BookingStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class TeacherSlotController extends Controller
{
    // 1. جلب جميع مواعيد المعلم (المستقبلية)
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->hasRole('teacher')) {
            return response()->json([
                'status' => 'error',
                'message' => 'غير مصرح لك. هذه الصفحة مخصصة للمعلمين فقط.',
            ], 403);
        }

        $cacheKey = "teacher_schedule:{$user->id}:slots:".now()->toDateString();
        $tags = ["teacher_{$user->id}", 'teacher_slots'];

        $fetchSlots = function () use ($user) {
            return TeacherSlot::where('teacher_id', $user->id)
                ->where('slot_date', '>=', now()->toDateString()) // جلب مواعيد اليوم والمستقبل فقط
                ->orderBy('slot_date')
                ->orderBy('start_time')
                ->get()
                ->groupBy('slot_date'); // تجميعها حسب اليوم لتسهيل عرضها في الواجهة
        };

        $slots = Cache::supportsTags()
            ? Cache::tags($tags)->remember($cacheKey, now()->addMinutes(15), $fetchSlots)
            : Cache::remember($cacheKey, now()->addMinutes(15), $fetchSlots);

        return response()->json([
            'status' => 'success',
            'data' => $slots,
        ]);
    }

    // 2. إضافة موعد متاح جديد
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->hasRole('teacher')) {
            return response()->json([
                'status' => 'error',
                'message' => 'غير مصرح لك بإضافة مواعيد. يجب أن تمتلك حساب معلم.',
            ], 403);
        }

        if ($user->is_active === false) {
            return response()->json([
                'status' => 'error',
                'message' => 'حسابك معطل حالياً. يرجى مراجعة إدارة المنصة.',
            ], 403);
        }

        $profile = $user->teacherProfile;
        if (! $profile || ! $profile->is_verified) {
            return response()->json([
                'status' => 'error',
                'message' => 'يجب توثيق حسابك واعتماده من قبل الإدارة لتتمكن من إضافة المواعيد.',
            ], 403);
        }

        $request->validate([
            'slot_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
        ], [
            'end_time.after' => 'يجب أن يكون وقت النهاية بعد وقت البداية.',
            'slot_date.after_or_equal' => 'لا يمكنك إضافة مواعيد في الماضي.',
        ]);

        if ($request->slot_date === now()->toDateString() && $request->start_time <= now()->format('H:i')) {
            return response()->json([
                'status' => 'error',
                'message' => 'لا يمكنك إضافة موعد في وقت قد مضى اليوم.',
            ], 422);
        }

        $result = DB::transaction(function () use ($user, $request) {
            // Pessimistic lock to serialize slot creation for this teacher and prevent concurrent overlap race condition
            User::where('id', $user->id)->lockForUpdate()->first();

            // 🛡️ التحقق من التضارب الزمني (Time Overlap Security Check)
            $overlappingSlot = TeacherSlot::where('teacher_id', $user->id)
                ->where('slot_date', $request->slot_date)
                ->where(function ($query) use ($request) {
                    $query->where('start_time', '<', $request->end_time)
                        ->where('end_time', '>', $request->start_time);
                })
                ->lockForUpdate()
                ->first();

            if ($overlappingSlot) {
                return [
                    'error' => true,
                    'message' => 'يوجد تضارب زمني! لديك موعد آخر في هذا الوقت يبدأ الساعة '.substr($overlappingSlot->start_time, 0, 5),
                ];
            }

            // إنشاء الموعد
            $slot = TeacherSlot::create([
                'teacher_id' => $user->id,
                'slot_date' => $request->slot_date,
                'start_time' => $request->start_time,
                'end_time' => $request->end_time,
                'status' => 'available',
            ]);

            return ['error' => false, 'slot' => $slot];
        });

        if ($result['error']) {
            return response()->json([
                'status' => 'error',
                'message' => $result['message'],
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'تم إضافة الموعد بنجاح!',
            'data' => $result['slot'],
        ], 201);
    }

    // 3. حذف موعد (فقط إذا لم يتم حجزه بعد)
    public function destroy(Request $request, $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->hasRole('teacher')) {
            return response()->json([
                'status' => 'error',
                'message' => 'غير مصرح لك بحذف المواعيد.',
            ], 403);
        }

        $result = DB::transaction(function () use ($user, $id): array {
            $slot = TeacherSlot::where('teacher_id', $user->id)
                ->lockForUpdate()
                ->findOrFail($id);

            $hasActiveBooking = Booking::where('teacher_slot_id', $slot->id)
                ->whereIn('status', [
                    BookingStatus::PENDING_PAYMENT,
                    BookingStatus::SCHEDULED,
                    BookingStatus::IN_PROGRESS,
                ])
                ->exists();

            // حماية: لا يمكن حذف موعد محجوز أو منتهي
            if ($slot->status !== 'available' || $hasActiveBooking) {
                return [
                    'forbidden' => true,
                    'message' => 'لا يمكن حذف هذا الموعد لأنه '.($slot->status === 'booked' || $hasActiveBooking ? 'محجوز من قبل طالب' : 'غير متاح').'.',
                ];
            }

            $hasHistoricalBookings = Booking::withTrashed()
                ->where('teacher_slot_id', $slot->id)
                ->exists();

            if ($hasHistoricalBookings) {
                $slot->delete();
            } else {
                $slot->forceDelete();
            }

            return ['forbidden' => false];
        });

        if ($result['forbidden']) {
            return response()->json([
                'status' => 'error',
                'message' => $result['message'],
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'تم حذف الموعد بنجاح.',
        ]);
    }
}
