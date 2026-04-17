import { auth } from "./auth";
import { NextResponse } from "next/server";

export default auth(async (req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const isOnboarded = req.auth?.user?.onboarded;
  const isInstitute = req.auth?.user?.role === "INSTITUTE_ADMIN" || req.auth?.user?.userType === "institute";


  const pathname = nextUrl.pathname;

  // These paths should ALWAYS be accessible — never redirect from them
  const isAlwaysAllowed =
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.match(/\.(.*)$/); // Allow ANY file with an extension (e.g. .png, .ico, .svg, .webmanifest)

  if (isAlwaysAllowed) {
    return NextResponse.next();
  }

  const isPublicRoute =
    pathname === "/" ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/verify");

  // 1. Not logged in + private route → send to sign-in
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(new URL("/sign-in", nextUrl));
  }

  // 2. Logged in + on a public auth page → send to appropriate page
  if (isLoggedIn && isPublicRoute && !pathname.startsWith("/verify")) {
    let target = "/onboarding";
    if (isOnboarded) {
        target = isInstitute ? "/admin-dashboard" : "/dashboard";
    }
    return NextResponse.redirect(new URL(target, nextUrl));
  }

  // 3. Logged in + onboarded + hitting the wrong dashboard
  if (isLoggedIn && isOnboarded) {
      if (isInstitute && pathname === "/dashboard") {
          return NextResponse.redirect(new URL("/admin-dashboard", nextUrl));
      }
      if (!isInstitute && pathname === "/admin-dashboard") {
          return NextResponse.redirect(new URL("/dashboard", nextUrl));
      }
  }

  // 3. All other cases: allow through (onboarding enforcement is handled by individual pages)
  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     *
     * Static asset file-extension filtering is handled at runtime
     * by the pathname.match(/\.(.*)$/) check inside the middleware function.
     */
    "/((?!api|_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt).*)",
  ],
};