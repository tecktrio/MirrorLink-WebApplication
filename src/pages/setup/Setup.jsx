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
    <div className="space-y-4">
      <h1 className="site-overview-heading text-xl text-balance">Site overview</h1>
      <SiteAnalytics key={siteId} siteId={siteId} loginKey={loginKey} />
    </div>
  );
}
