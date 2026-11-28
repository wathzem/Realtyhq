import { NextResponse, type NextRequest } from "next/server";
import { dashboardEnabled } from "@/lib/flags";

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Website-only mode: the agent dashboard and its sign-in pages are not reachable.
  if (!dashboardEnabled) {
    return NextResponse.redirect(new URL("/#join", req.url));
  }
  // Optimistic check only. Real authorization happens in requireUser().
  if ((path.startsWith("/app") || path.startsWith("/admin")) && !req.cookies.has("rhq_session")) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/login", "/signup", "/api/export/:path*"],
};
