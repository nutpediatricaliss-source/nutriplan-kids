import { Navigate, useSearchParams } from "react-router-dom";
import DashboardAgenda from "@/components/DashboardAgenda";

export default function Dashboard() {
  const [searchParams] = useSearchParams();

  if (searchParams.get("tab") === "menus") {
    return <Navigate to="/menus" replace />;
  }

  return <DashboardAgenda />;
}
