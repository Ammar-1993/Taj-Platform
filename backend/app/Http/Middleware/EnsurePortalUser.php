<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePortalUser
{
    /**
     * Handle an incoming request.
     * Prevents administrative accounts (restricted exclusively to the Filament
     * web-session governance panel) from authenticating against or consuming
     * public SPA Sanctum API endpoints, revoking any stray API tokens immediately.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && method_exists($user, 'hasRole') && $user->hasRole('admin')) {
            if (method_exists($user, 'tokens')) {
                $user->tokens()->delete();
            }

            return response()->json([
                'status' => 'error',
                'message' => 'لا يُسمح بتسجيل دخول حسابات الإدارة عبر هذه البوابة. يرجى استخدام بوابة الإدارة المخصصة.',
            ], 403);
        }

        return $next($request);
    }
}
