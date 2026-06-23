import Dashboard from "../components/Dashboard";
import { trendData } from "../lib/trendData";

export default function Page() {
  return <Dashboard data={trendData} />;
}
