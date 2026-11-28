import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only. Real authorization happens in requireUser().
export function proxy(req: NextRequest) {
  if (!req.cookies.has("rhq_session")) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/admin/:path*"] };
