<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Support\StoreSupportTicketRequest;
use App\Models\Booking;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tickets = SupportTicket::where('user_id', $request->user()->id)
            ->latest()
            ->paginate(10);

        return response()->json([
            'status' => 'success',
            'data' => $tickets,
        ]);
    }

    public function store(StoreSupportTicketRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $bookingId = $validated['booking_id'] ?? null;

        if ($bookingId) {
            $booking = Booking::find($bookingId);
            $userId = (int) $request->user()->id;

            if ($booking
                && (int) $booking->student_id !== $userId
                && (int) $booking->teacher_id !== $userId
                && (int) $booking->booked_by_id !== $userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'الحجز المحدد لا يتبع لحسابك.',
                ], 403);
            }
        }

        SupportTicket::create([
            'user_id' => $request->user()->id,
            'booking_id' => $bookingId,
            'subject' => $validated['subject'],
            'description' => $validated['description'],
            'status' => 'open',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'تم استلام تذكرتك بنجاح، سيقوم فريق الدعم بمراجعتها والرد عليك قريباً.',
        ]);
    }
}
