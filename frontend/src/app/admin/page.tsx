import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { fetchPawnItems } from "@/lib/api";
import { getAdminSession } from "@/lib/auth";
import type { PawnItem } from "@/lib/pawn";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-obsidian-900" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-2xl border border-obsidian-800 bg-obsidian-900/70"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-obsidian-800 bg-obsidian-900/70" />
    </div>
  );
}

async function AdminLedgerContent() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  let items: PawnItem[] = [];
  let configWarning: string | null = null;

  try {
    items = await fetchPawnItems(session.idToken);
  } catch (error) {
    configWarning =
      error instanceof Error
        ? error.message
        : "Unable to fetch items from the AWS SAM API.";
  }

  return (
    <AdminDashboardClient
      initialItems={items}
      adminEmail={session.email}
      configWarning={configWarning}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminLedgerContent />
    </Suspense>
  );
}
