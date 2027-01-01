import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/layout/Sidebar";

import { Inter } from "next/font/google";
import s from "../workspace.module.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");

  const usage = await db.usageRecord.findUnique({
    where: {
      workspaceId_month: {
        workspaceId: workspace.id,
        month: new Date().toISOString().slice(0, 7),
      },
    },
  });

  return (
    <div className={`${s.shell} ${s.workspace} ${inter.className}`}>
      <Sidebar
        user={{
          name: user.name,
          username: user.username,
          avatarUrl: user.avatarUrl,
        }}
        usage={
          usage
            ? { reviewsCount: usage.reviewsCount, reviewLimit: usage.reviewLimit }
            : { reviewsCount: 0, reviewLimit: 50 }
        }
      />
      <main className="min-w-0 flex-1 overflow-x-auto">
        {children}
      </main>
    </div>
  );
}

