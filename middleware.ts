import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAdmin = token?.role === "admin";
    const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");

    // Protect admin routes
    if (isAdminRoute && !isAdmin) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow public access to all routes except admin
        const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");
        if (isAdminRoute) {
          return token?.role === "admin";
        }
        return true; // Allow access to public routes
      },
    },
  }
);

export const config = {
  matcher: ["/admin/:path*"],
};

