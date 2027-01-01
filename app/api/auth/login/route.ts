import { NextResponse } from "next/server";
import { getGithubAuthUrl, isGithubConfigured } from "@/lib/auth";
import { randomBytes } from "node:crypto";

export async function GET(req: Request) {
  if (!isGithubConfigured()) return NextResponse.redirect(new URL("/login", req.url));
  const state = randomBytes(32).toString("hex");
  const response = NextResponse.redirect(getGithubAuthUrl(state));
  response.cookies.set("reviewiq_oauth_state", state, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: 600, path: "/api/auth/callback/github",
  });
  return response;
}
