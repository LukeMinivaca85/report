import { Layout } from "@/components/layout";
import { AdminLogin, AdminReportDetailPage, AdminReports } from "@/pages/admin";
import { ReportSuccess, ReportWizard } from "@/pages/report";
import { AntiRetaliation, EmergencyHelp, Home, HowItWorks, Privacy } from "@/pages/static";
import { Track } from "@/pages/track";
import { useEffect, useState } from "react";

function route(path: string) {
  if (path === "/") return <Home />;
  if (path === "/privacy") return <Privacy />;
  if (path === "/how-it-works") return <HowItWorks />;
  if (path === "/anti-retaliation") return <AntiRetaliation />;
  if (path === "/emergency-help") return <EmergencyHelp />;
  if (path === "/track") return <Track />;
  if (path === "/report/success") return <ReportSuccess />;
  if (path.startsWith("/report")) return <ReportWizard path={path} />;
  if (path === "/admin") return <AdminLogin />;
  if (path === "/admin/reports") return <AdminReports />;
  const adminMatch = path.match(/^\/admin\/reports\/([^/]+)$/);
  if (adminMatch) return <AdminReportDetailPage id={adminMatch[1]} />;
  const caseMatch = path.match(/^\/case\/([^/]+)$/);
  if (caseMatch) return <Track />;
  return <Home />;
}

export function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  return <Layout>{route(path)}</Layout>;
}
