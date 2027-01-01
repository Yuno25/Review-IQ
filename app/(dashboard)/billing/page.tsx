import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Billing" };

const plans = [
  { name: "Free", price: 0, reviews: 50, tokens: 500000, features: ["1 workspace", "GitHub sign-in", "Issue detection"] },
  { name: "Pro", price: 19, reviews: 500, tokens: 5000000, features: ["3 workspaces", "GitHub PR comments", "Priority processing"] },
  { name: "Team", price: 49, reviews: null, tokens: null, features: ["Unlimited workspaces", "Custom review rules", "Team analytics"] },
];
const format = (value: number | null) => value === null ? "Unlimited" : value.toLocaleString("en-US");

export default async function BillingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");
  const workspaceId = workspace.id;
  const month = new Date().toISOString().slice(0, 7);
  const [subscription, usage] = await Promise.all([
    db.subscription.findUnique({ where: { workspaceId } }),
    db.usageRecord.findUnique({ where: { workspaceId_month: { workspaceId, month } } }),
  ]);
  const current = subscription?.plan ?? "FREE";
  const plan = plans.find(p => p.name.toUpperCase() === current);
  const meters = [
    { name: "Pull request reviews", used: usage?.reviewsCount ?? 0, limit: usage?.reviewLimit ?? plan?.reviews },
    { name: "Estimated tokens", used: usage?.tokensUsed ?? 0, limit: usage?.tokenLimit ?? plan?.tokens },
  ];
  return (
    <div className={s.dashboard}>
      <PageHeader context={workspace.name} title="Billing">
        <span className={s.status}>{current.toLowerCase()} plan</span>
      </PageHeader>
      <section className={s.panel}>
        <div className={s.row}><h2>Monthly usage</h2><small>{month} / UTC</small></div>
        <div className={s.columns}>
          {meters.map(({ name, used, limit }) => (
            <div className={s.meter} key={name}>
              <p>{name}</p>
              <strong>{format(used)}</strong> {limit !== undefined && <> / {format(limit)}</>}
              {limit != null && limit > 0 && <progress aria-label={name} max={limit} value={used} />}
            </div>
          ))}
        </div>
      </section>
      <section className={s.panel}>
        <h2>Plans</h2>
        <p className={s.caption}>Plan changes and checkout aren’t available yet.</p>
        <div className={s.plans}>
          {plans.map(item => {
            const active = item.name.toUpperCase() === current;
            return <div key={item.name} data-active={active}>
              <div className={s.row}><h3>{item.name}</h3><small>{active ? "Current" : item.name === "Free" ? "Basic" : "Planned"}</small></div>
              <p><strong>${item.price}</strong> / month</p>
              <ul className={s.points}>
                <li>{format(item.reviews)} reviews per month</li>
                <li>{format(item.tokens)} tokens per month</li>
                {item.features.map(feature => <li key={feature}>{feature}</li>)}
              </ul>
            </div>;
          })}
        </div>
      </section>
    </div>
  );
}
