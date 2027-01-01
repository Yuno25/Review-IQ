"use client";

import { useEffect, useState } from "react";
import { FileCode2, GitBranch, GitPullRequest, Check } from "lucide-react";
import s from "./landing.module.css";

const steps = [
  {
    name: "Connect a repository",
    text: "Sign in with GitHub and choose a project under Repositories. ReviewIQ saves the connection to your workspace.",
    icon: GitBranch,
    lines: ["github.com / studio / storefront", "branch   main", "language TypeScript", "Repository connected"],
  },
  {
    name: "Choose a pull request",
    text: "Select a pending pull request from your dashboard. The AI engine reads the diff and flags issues with a severity and a suggested fix.",
    icon: GitPullRequest,
    lines: ["#124   Handle missing profiles", "+12    −4    src/services/user.ts", "line 4   return user.name;", "1 high priority finding"],
  },
  {
    name: "Check the fix",
    text: "Open the report in Reviews. Check the suggested change against the surrounding code, then run your tests before merging.",
    icon: Check,
    lines: ["#124   Missing null check", "const user = await getUser(id);", "+ if (!user) return null;", "return user.name;"],
  },
];

export function Walkthrough() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return (
    <section className={s.block} id="features">
      <div data-enter className={s.eyebrow}>01 / Workflow</div>
      <h2 data-enter>How it works</h2>
      <div className={s.split}>
        <div className={s.steps} data-enter>
          {steps.map(({ name, text }, index) => (
            <div key={name}>
              <button aria-pressed={active === index} aria-controls="workflow-example"
                onClick={() => setActive(index)}>
                <span>0{index + 1}</span>{name}
              </button>
              {active === index && <p>{text}</p>}
            </div>
          ))}
        </div>
        <div className={s.terminal} id="workflow-example" data-enter>
          <div className={s.bar}><step.icon size={17} /> Sample workflow <span>0{active + 1} / 03</span></div>
          <div key={active} aria-live="polite" className={s.output}>
            {step.lines.map(line => <div key={line}>{line}</div>)}
          </div>
        </div>
      </div>
    </section>
  );
}

const cases = [
  ["Performance", "src/orders.ts", "One request per order", "The loop waits for each lookup before starting the next. Fetch the orders in a single query.", "for (const id of ids) await load(id);", "await loadMany(ids);"],
  ["Reliability", "src/cart.ts", "A valid zero gets replaced", "A quantity of zero is intentional. Use the default only when the quantity is missing.", "const count = quantity || 1;", "const count = quantity ?? 1;"],
  ["Maintenance", "src/cache.ts", "An unexplained timeout", "Name the duration and include the unit so the next reader can tell how long entries stay cached.", "cache.set(key, data, 3600);", "cache.set(key, data, ONE_HOUR_SECONDS);"],
];

export function Examples() {
  const [selected, setSelected] = useState(0);
  const [, file, title, text, before, after] = cases[selected];
  return (
    <section className={s.block} id="examples">
      <div data-enter className={s.eyebrow}>02 / Sample findings</div>
      <h2 data-enter>What a review catches</h2>
      <div className={s.filters} data-enter>
        {cases.map(([label], i) => (
          <button key={label} aria-pressed={selected === i} onClick={() => setSelected(i)}>{label}</button>
        ))}
      </div>
      <div className={s.example} key={file} aria-live="polite">
        <div>
          <div className={s.bar}><FileCode2 size={17} />{file}</div>
          <code>− {before}</code>
          <code>+ {after}</code>
        </div>
        <div><h3>{title}</h3><p>{text}</p></div>
      </div>
    </section>
  );
}

export function ScrollEffects() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const elements = document.querySelectorAll(`.${s.page} [data-enter]`);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add(s.visible);
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -4% 0px" });
    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return <div aria-hidden className={s.progress} />;
}

