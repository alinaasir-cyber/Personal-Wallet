import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "pf_session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/transactions",
  "/gym",
  "/vacation",
  "/health",
  "/date",
  "/investments",
  "/categories",
  "/settings",
  "/forex",
];

async function hasValidSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret || secret.length < 16) return false;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return Boolean(payload.sub && payload.role === "USER");
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const authed = await hasValidSession(req);

  if (isProtected && !authed) {
    const loginUrl = new URL("/signin", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/gym/:path*",
    "/vacation/:path*",
    "/health/:path*",
    "/date/:path*",
    "/investments/:path*",
    "/categories/:path*",
    "/settings/:path*",
    "/forex/:path*",
    "/signin",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ],
};
