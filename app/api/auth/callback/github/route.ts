import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { exchangeCodeForToken, getGithubUser, isGithubConfigured, setSession } from "@/lib/auth";
import { sealToken } from "@/lib/github-token";

export async function GET(req: NextRequest) {
  const fail = (error: string) => NextResponse.redirect(new URL("/login?error=" + error, req.url));
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("reviewiq_oauth_state")?.value;
  jar.delete({ name: "reviewiq_oauth_state", path: "/api/auth/callback/github" });
  if (!code || !state || !isGithubConfigured()) return fail("missing_params");
  if (!expected || state !== expected) return fail("invalid_state");

  try {
    const accessToken = await exchangeCodeForToken(code);
    const profile = await getGithubUser(accessToken);
    if (!Number.isSafeInteger(profile.id) || !profile.login) return fail("auth_failed");
    const allowed = process.env.PREVIEW_GITHUB_IDS?.split(",").map(id => id.trim());
    if ((process.env.NODE_ENV === "production" || allowed?.some(Boolean)) &&
      !allowed?.includes(String(profile.id))) return fail("restricted");

    const fields = {
      username: profile.login, email: profile.email, name: profile.name,
      avatarUrl: profile.avatar_url, githubToken: sealToken(accessToken, profile.id),
    };
    // GitHub numeric identity is stable across username changes.
    const user = await db.user.upsert({
      where: { githubId: profile.id },
      create: { githubId: profile.id, ...fields }, update: fields,
    });
    const workspace = await db.workspace.findFirst({ where: { ownerId: user.id } }) ??
      await db.workspace.create({
        data: {
          name: `${profile.name ?? profile.login}'s Workspace`,
          slug: `github-${profile.id}`,
          ownerId: user.id,
          members: { create: { userId: user.id, role: "OWNER" } },
          subscription: { create: { plan: "FREE" } },
          usageRecords: { create: { month: new Date().toISOString().slice(0, 7) } },
        },
      });
    await setSession({ userId: user.id, username: user.username, workspaceId: workspace.id, githubId: profile.id });
    return NextResponse.redirect(new URL("/dashboard", req.url));
  } catch {
    return fail("auth_failed");
  }
}
