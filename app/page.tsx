import Link from "next/link";
import { Inter } from "next/font/google";
import { ArrowRight, ArrowUpRight, Github } from "lucide-react";
import SampleReview from "./SampleReview";
import s from "./landing.module.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--landing-sans" });

import { Examples, ScrollEffects, Walkthrough } from "./LandingDemos";

const questions = [
  ["Which files does the AI engine read?", "For a pull request, it samples up to 20 changed files and 3,000 characters per patch. A repository review selects up to eight files from the first 50 eligible source files and reads up to 1,500 characters per file."],
  ["Can I connect private repositories?", "Yes, if your GitHub account has access and your organization allows it. ReviewIQ sends selected code to an external AI service for analysis. Check your team’s policy before connecting a private project."],
  ["Will a suggestion change my code?", "No. You decide which suggestions to use. The preview on this page changes only the sample shown here."],
  ["Where can I find past reviews?", "Open Reviews in your workspace for saved pull request reports. Repository scans are shown on the repository page for the current session."],
];

const scores = [
  ["Security", 92], ["Performance", 76], ["Maintainability", 88],
  ["Test coverage", 64], ["Documentation", 81],
] as const;
export default function LandingPage() {
  return (
    <div className={`${inter.variable} ${s.page}`}>
      <ScrollEffects />
      <div className={s.wrap} id="top">
        <header className={s.header}>
          <a className={s.brand} href="/" aria-label="ReviewIQ home">
            <span className={s.mark} aria-hidden />ReviewIQ
          </a>
          <nav aria-label="Main">
            <a href="#demo">Product</a>
            <a href="#features">Workflow</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Link className={s.signIn} href="/login">Sign in <ArrowUpRight size={19} /></Link>
        </header>
        <main>
          <section className={s.hero}>
            <h1>Code review,<br />before the <span>merge.</span></h1>
            <div>
              <p>ReviewIQ checks your pull requests and suggests fixes alongside the code.</p>
              <div className={s.actions}>
                <Link className={s.connect} href="/login"><Github size={21} />Connect GitHub</Link>
                <a className={s.more} href="#features">See how it works <ArrowRight size={18} /></a>
              </div>
            </div>
          </section>
          <SampleReview />
          <Walkthrough />
          <Examples />
          <section className={s.block} id="repository">
            <div className={s.eyebrow} data-enter>03 / Repository review</div>
            <div className={s.split}>
              <div data-enter>
                <h2>Beyond the diff</h2>
                <p>Run a repository review to see where to focus next. The AI engine samples source files and scores five areas, from security to documentation.</p>
                <p>These scores are estimates. Test coverage reflects the code sample, not a measured coverage run.</p>
              </div>
              <div className={s.report} data-enter>
                <div className={s.bar}>Sample report <span>studio / storefront</span></div>
                {scores.map(([name, score]) => (
                  <div className={s.metric} key={name}>
                    {name}<div><span style={{ width: score + "%" }} /></div>{score}
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className={s.block} id="pricing">
            <div className={s.eyebrow} data-enter>04 / Pricing</div>
            <h2 data-enter>Start with 50 reviews</h2>
            <div className={s.plans}>
              {[
                ["Free", "$0", "50 pull request reviews per month"],
                ["Pro", "$19", "500 pull request reviews per month"],
                ["Team", "$49", "Unlimited pull request reviews"],
              ].map(([name, price, detail], i) => (
                <div data-enter key={name}>
                  <h3>{name}</h3>
                  <p><strong>{price}</strong> / month</p>
                  <p>{detail}</p>
                  {i === 0 ? <Link href="/login" className={s.more}>Get started <ArrowRight size={17} /></Link> : <small>Planned</small>}
                </div>
              ))}
            </div>
          </section>
          <section className={s.section} id="faq">
            <div data-enter>
              <div className={s.eyebrow}>05 / FAQ</div>
              <h2>Common questions</h2>
            </div>
            <div data-enter>
              {questions.map(([question, answer]) => (
                <details className={s.question} key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section className={s.outro} data-enter>
            <div>
              <h2>Review your next change.</h2>
              <Link href="/login" className={s.connect}><Github size={21} />Connect GitHub</Link>
            </div>
            <svg aria-hidden viewBox="0 0 393 130">
              <defs>
                <pattern id="characters" width="26" height="24" patternUnits="userSpaceOnUse">
                  <text x="0" y="10">++ /</text><text x="1" y="22"># 01</text>
                </pattern>
              </defs>
              <path fill="url(#characters)" d="M0 65 68 1h38L39 65l67 64H68ZM126 1h38l68 64-68 64h-38l67-64Z" />
              <path fill="url(#characters)" d="M252 78l18-18 32 31 72-88 19 16-89 110Z" />
            </svg>
          </section>
        </main>
        <footer className={s.footer}>
          <span>ReviewIQ</span>
          <a href="#top">Back to top ↑</a>
        </footer>
      </div>
    </div>
  );
}


