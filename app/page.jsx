import Dashboard from "../components/Dashboard";
import { getTrends } from "../lib/getTrends";

// Regenerate the page at most once an hour, so a fresh weekly refresh
// (written to Blob by /api/refresh) shows up without a redeploy.
export const revalidate = 3600;

export default async function Page() {
  const data = await getTrends();
  return <Dashboard data={data} />;
}
