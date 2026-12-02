import Dashboard from "@/components/dashboard";
import { getOverview } from "@/lib/overview";
import { requireVaultPage } from "@/lib/page-auth";

export default async function DashboardPage() {
  return <Dashboard initial={getOverview(await requireVaultPage())} />;
}
