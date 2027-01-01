import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Github, LockKeyhole } from "lucide-react";
import { Inter } from "next/font/google";
import { isGithubConfigured } from "@/lib/auth";
import s from "../workspace.module.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });
export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const configured = isGithubConfigured();
  const errors = new Map([
    ["missing_params", "GitHub sign-in was interrupted. Please try again."],
    ["invalid_state", "Your sign-in link expired. Start again below."],
    ["restricted", "This account is not on the private preview access list."],
    ["auth_failed", "We couldn’t complete GitHub sign-in. Please try again."],
  ]);
  return (
    <main className={`${s.shell} ${s.login} ${inter.className}`}>
      <header className={s.loginHeader}>
        <Link className={s.logo} href="/">ReviewIQ</Link>
        <Link href="/" className={s.inline}><ArrowLeft size={16} /> Back home</Link>
      </header>
      <div className={s.loginBody}>
        <div className={s.poster}>
          <small>01 / Code review</small>
          <h1>Before the<br /><em>merge.</em></h1>
          <svg viewBox="0 0 520 136" aria-hidden="true" fill="none">
            <path d="M0 68H520 M55 68C115 68 100 14 165 14H275C335 14 320 68 380 68 M164 68C225 68 210 122 270 122H357C420 122 405 68 463 68" />
            {[[55,68],[165,14],[275,14],[164,68],[270,122],[357,122],[380,68],[463,68]].map(([x,y]) =>
              <circle key={x} cx={x} cy={y} r="5" />)}
          </svg>
          <p>Read the diff. Check the suggestion. Decide what ships.</p>
        </div>
        <section className={s.signIn}>
          <small>Workspace access</small>
          <h2>Sign in to ReviewIQ</h2>
          <p>Use your GitHub account to connect repositories and open your reviews.</p>
          {configured ? (
            <>
              {error && <p role="alert">{errors.get(error) ?? "Sign-in failed. Please try again."}</p>}
              <a className={s.primary} href="/api/auth/login">
                <Github size={20} /> Continue with GitHub <ArrowUpRight size={18} />
              </a>
              <div className={s.note}>
                <LockKeyhole size={16} />
                <span>GitHub will ask for access to your profile, email and repositories, including private ones.</span>
              </div>
            </>
          ) : (
            <div className={s.notice} role="alert">
              GitHub sign-in is unavailable.
              {process.env.NODE_ENV === "development" && (
                <p>Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env using your{" "}
                  <a href="https://github.com/settings/developers">GitHub OAuth app</a>, then refresh.</p>
              )}
            </div>
          )}
          <Link className={s.inline} href="/#demo">Explore a sample review <ArrowUpRight size={15} /></Link>
        </section>
      </div>
      <footer className={s.loginHeader}>
        <span>50 free pull request reviews per month</span>
        <Link href="/#faq">Common questions ↗</Link>
      </footer>
    </main>
  );
}
