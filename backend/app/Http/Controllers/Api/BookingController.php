<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Booking\StoreBookingRequest;
use App\Models\Booking;
use App\Models\User;
use App\Services\BookingService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    protected BookingService $bookingService;

    public function __construct(BookingService $bookingService)
    {
        $this->bookingService = $bookingService;
    }

    // 1. إنشاء حجز جديد (تنفيذ الدفع والحجز)
    public function store(StoreBookingRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $booking = $this->bookingService->createBooking(
                $user,
                (int) $request->teacher_slot_id,
                $request->promo_code,
                $request->child_id !== null ? (int) $request->child_id : null
            );

            $booking->load([
                'teacher:id,name,email',
                'teacherSlot:id,slot_date,start_time,end_time,status',
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'تم تأكيد الحجز وخصم المبلغ بنجاح!',
                'data' => $booking,
            ], 201);

        } catch (DomainException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], $e->statusCode());
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    // 2. جلب قائمة حجوزاتي
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Booking::with([
            'teacher:id,name,email',
            'student:id,name,email',
            'teacherSlot:id,slot_date,start_time,end_time,status',
            'review:id,booking_id,rating,comment',
        ]);

        if ($user->hasRole('teacher')) {
            $query->where('teacher_id', $user->id);
        } else {
            $query->where(function ($q) use ($user) {
                $q->where('student_id', $user->id)
                    ->orWhere('booked_by_id', $user->id);
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $bookings = $query->orderBy('booking_date', 'desc')->paginate(10);

        return response()->json([
            'status' => 'success',
            'data' => $bookings,
        ]);
    }

    // 3. إنهاء الحصة وتحويل الأرباح للمعلم (هذه الدالة كانت خارج الـ Class في كودك)
    public function complete(Request $request, $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $booking = Booking::findOrFail($id);

        // حماية: لا يمكن لأحد إنهاء الحصة إلا المعلم صاحب الحصة
        if ($user->id !== $booking->teacher_id) {
            return response()->json(['message' => 'غير مصرح لك بإنهاء هذه الحصة'], 403);
        }

        if ($booking->status === 'abandoned') {
            return response()->json([
                'status' => 'error',
                'message' => 'هذه الحصة معلقة لدى الإدارة للمراجعة ولا يمكن إكمالها.',
            ], 400);
        }

        try {
            $completedBooking = $this->bookingService->completeBooking($booking, $user);

            return response()->json([
                'status' => 'success',
                'message' => 'تم إنهاء الحصة بنجاح وتحويل الأرباح لمحفظتك! 💰',
                'data' => $completedBooking,
            ]);

        } catch (DomainException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], $e->statusCode());
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    // إلغاء الحصة — المعلم: في أي وقت | الطالب/ولي الأمر: قبل 24 ساعة فقط
    public function cancel(Request $request, $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $booking = Booking::with('teacherSlot')->findOrFail($id);

        $isTeacher = (int) $user->id === (int) $booking->teacher_id;
        $isStudent = (int) $user->id === (int) $booking->student_id;
        $isBookingParent = (int) $user->id === (int) $booking->booked_by_id && $user->hasRole('parent');

        // ── التحقق من الهوية: المعلم أو الطالب أو ولي الأمر الذي دفع ──
        if (! $isTeacher && ! $isStudent && ! $isBookingParent) {
            return response()->json(['message' => 'غير مصرح لك بإلغاء هذه الحصة.'], 403);
        }

        if ($booking->status === 'abandoned') {
            return response()->json([
                'status' => 'error',
                'message' => 'هذه الحصة معلقة لدى الإدارة للمراجعة ولا يمكن إلغاؤها.',
            ], 400);
        }

        // ── قيد الـ 24 ساعة: ينطبق فقط على الطلاب وأولياء الأمور ──
        if (! $isTeacher) {
            $slotDate = optional($booking->teacherSlot)->slot_date;
            $startTime = optional($booking->teacherSlot)->start_time ?? '00:00:00';

            if ($slotDate) {
                // دمج التاريخ والوقت للحصول على لحظة بدء الحصة الدقيقة
                $sessionStart = Carbon::parse("{$slotDate} {$startTime}");
                $hoursUntil = now()->diffInHours($sessionStart, absolute: false);

                if ($hoursUntil < 24) {
                    return response()->json([
                        'message' => 'لا يمكن إلغاء الحجز قبل أقل من 24 ساعة من موعد الحصة. يرجى التواصل مع المعلم.',
                    ], 422);
                }
            }
        }

        try {
            $this->bookingService->cancelBooking($booking, $user);

            return response()->json([
                'status' => 'success',
                'message' => $isTeacher
                    ? 'تم إلغاء الحصة وإرجاع المبلغ لمحفظة الطالب بنجاح.'
                    : 'تم إلغاء حجزك وإرجاع المبلغ لمحفظتك بنجاح.',
            ]);
        } catch (DomainException $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], $e->statusCode());
        } catch (Exception $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 400);
        }
    }
}
