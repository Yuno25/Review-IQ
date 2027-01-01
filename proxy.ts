import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

const publicPaths = new Set([
  "/", "/login", "/api/auth/login", "/api/auth/callback/github",
  "/api/auth/logout", "/api/webhooks/github",
]);

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (publicPaths.has(path)) return NextResponse.next();
  if (!(await getSessionFromRequest(req))) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
