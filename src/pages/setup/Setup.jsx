import { useContext } from "react";
import { CookieContext } from "../../Contexts/CookieContext";
import SiteAnalytics from "./SiteAnalytics";

export default function Setup() {
  const { getCookie } = useContext(CookieContext);
  const siteId = getCookie("site_id");
  const loginKey = getCookie("login_key");

  if (!siteId) {
    return <p className="text-sm text-neutral-600">Select a site to view its overview.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="site-overview-heading text-xl font-bold text-black text-balance">Site overview</h1>
          <p className="text-xs text-neutral-500 mt-1 text-pretty">Screen capacity, live request volume, and per-display share for this site.</p>
        </div>
      </div>
      <SiteAnalytics key={siteId} siteId={siteId} loginKey={loginKey} />
    </div>
  );
}
