import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    const intendedPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (intendedPath && intendedPath !== "/login") {
      loginUrl.searchParams.set("redirect", intendedPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/classroom/:path*"],
};
