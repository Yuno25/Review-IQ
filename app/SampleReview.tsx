"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import s from "./landing.module.css";

export default function SampleReview() {
  const [preview, setPreview] = useState(false);
  return (
    <section className={s.review} id="demo" aria-labelledby="sample-title">
      <header>
        <p>Sample pull request</p>
        <h2 id="sample-title">Handle missing profiles <span>#124</span></h2>
        <svg className={s.branches} aria-hidden viewBox="0 0 500 82" fill="none">
          <path d="M0 41H500M68 41C110 41 98 10 140 10H300C340 10 326 41 372 41M195 41C239 41 220 72 270 72H400C443 72 428 41 475 41" />
          {[[68,41],[142,10],[252,10],[195,41],[372,41],[292,72],[401,72],[475,41]].map(([x,y]) =>
            <circle key={x} cx={x} cy={y} r="4" />)}
        </svg>
      </header>
      <div className={s.file}><FileText size={18} />src/services/user.ts</div>
      <div className={s.lines}>
        <code><b>export async function</b> getUserName(id: <i>string</i>): <i>Promise</i>&lt;<i>string</i> | <i>null</i>&gt; {"{"}</code>
        <code>{"  "}<b>const</b> user = <b>await</b> getUser(id);</code>
        {preview ? (
          <code className={s.highlight}>{"  "}<b>if</b> (!user) <b>return</b> <i>null</i>;</code>
        ) : <code> </code>}
        <code className={preview ? undefined : s.highlight}>{"  "}<b>return</b> user.name;</code>
        <aside className={s.thread} data-enter>
          <div className={s.byline}>
            <span className={s.mark} aria-hidden />ReviewIQ
            <span className={s.severity}>High</span>
            <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>
              {preview ? "Show original" : "Preview fix"}
            </button>
          </div>
          <h3>Missing null check</h3>
          <p>getUser can return null when the user does not exist.</p>
          <div className={s.fix}>+ &nbsp;<b>if</b> (!user) <b>return</b> <i>null</i>;</div>
        </aside>
        <code>{"}"}</code>
      </div>
    </section>
  );
}


