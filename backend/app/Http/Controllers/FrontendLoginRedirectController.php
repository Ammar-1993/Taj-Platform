<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;

class FrontendLoginRedirectController extends Controller
{
    public function __invoke(): RedirectResponse
    {
        $frontendUrl = rtrim((string) (config('app.frontend_url') ?: 'https://www.taj-edu.online'), '/');

        return redirect()->away($frontendUrl.'/login');
    }
}
