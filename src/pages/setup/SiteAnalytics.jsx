import { useEffect, useState } from "react";
import Skeleton from "../../components/Skeleton";
import { GET_SITE_ANALYTICS } from "../../serverRequests/ServerRequests";
import "./SiteAnalytics.css";

const periods = [
  ["24h", "Last 24 hours"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
];
const countFormat = new Intl.NumberFormat();
const percentage = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });
const hourLabel = new Intl.DateTimeFormat(undefined, { hour: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

function ActivityChart({ data, screen }) {
  const counts = screen ? screen.series : data.series.map(point => point.requests);
  const max = Math.max(1, ...counts);
  const label = data.bucket === "hour" ? hourLabel : dayLabel;
  const interval = Math.ceil(data.series.length / 6);
  const chartName = screen ? `Requests over time for ${screen.name}` : "Site requests over time";

  return (
    <figure className="site-analytics-figure">
      <figcaption>{chartName}</figcaption>
      <div className="site-analytics-chart-scroll">
        <ol className="site-analytics-chart">
          {data.series.map(({ time }, index) => {
            const date = new Date(time);
            const labelText = label.format(date);
            const requests = counts[index];
            const description = `${labelText} UTC: ${countFormat.format(requests)} requests`;
            return (
              <li key={time} title={description}>
                <span className="sr-only">{description}</span>
                <span className="site-analytics-bar-track" aria-hidden="true">
                  <i style={{ height: `${requests / max * 100}%` }} />
                </span>
                <span className="site-analytics-axis-label" aria-hidden="true">
                  {index % interval === 0 ? labelText : ""}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="site-analytics-note">Times shown in UTC. Peak: {countFormat.format(Math.max(0, ...counts))} requests per {data.bucket}.</p>
    </figure>
  );
}

function ScreenContribution({ screens, total, onSelect, selected }) {
  return (
    <section className="site-analytics-figure">
      <h3>Request share by screen</h3>
      {screens.length ? (
        <ul className="site-analytics-shares">
          {screens.map(screen => {
            const share = total ? screen.requests / total : 0;
            return (
              <li key={screen.id}>
                <button type="button" aria-pressed={screen.id === selected} onClick={() => onSelect(screen.id)}>
                  <span>
                    <strong>{screen.name}</strong>
                    <small>{screen.screen_type === "token" ? "Token screen" : "Broadcaster"}</small>
                  </span>
                  <span>{countFormat.format(screen.requests)} <small>requests</small></span>
                  <span>{percentage.format(share)}</span>
                  <span className="site-analytics-share-track" aria-hidden="true">
                    <i style={{ width: `${share * 100}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="site-analytics-note">There are no screens assigned to this site.</p>}
    </section>
  );
}

function SummaryCards({ data, capacity }) {
  const formatLimit = value => value == null ? "Unlimited" : countFormat.format(value);

  return (
    <dl className="site-analytics-totals">
      <div>
        <dt>Total requests</dt>
        <dd>{data ? countFormat.format(data.total_requests) : "—"}</dd>
        {data && <dd className="site-analytics-card-detail">
          {countFormat.format(data.screens.filter(screen => screen.requests > 0).length)} screens with requests
        </dd>}
      </div>
      {capacity && (
        <>
          <div>
            <dt>Available screens</dt>
            <dd>{formatLimit(capacity.available)}</dd>
            <dd className="site-analytics-card-detail">
              {countFormat.format(capacity.used)} used · {formatLimit(capacity.total)} total capacity at this site
            </dd>
          </div>
          <div><dt>Broadcasters</dt><dd>{countFormat.format(capacity.broadcasting)}</dd></div>
          <div><dt>Token screens</dt><dd>{countFormat.format(capacity.tokens)}</dd></div>
        </>
      )}
    </dl>
  );
}

export default function SiteAnalytics({ siteId, loginKey }) {
  const [period, setPeriod] = useState("7d");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [screenId, setScreenId] = useState("");

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    GET_SITE_ANALYTICS(loginKey, siteId, period).then(data => {
      if (current) setResponse(data);
    }).catch(err => {
      if (current) setError(err.message);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [loginKey, period, refresh, siteId]);

  const data = response?.period === period ? response : null;
  const screen = data?.screens.find(entry => entry.id === screenId);

  return (
    <section className="site-analytics" aria-labelledby="site-analytics-heading">
      <header className="site-analytics-header">
        <div>
          <h2 id="site-analytics-heading">Viewer requests</h2>
          <p className="site-analytics-note">Successful viewer connections and status checks, including repeated checks from the same viewer.</p>
        </div>
        <div className="site-analytics-controls">
          <label className="sr-only" htmlFor="site-analytics-period">Date range</label>
          <select id="site-analytics-period" value={period} onChange={event => setPeriod(event.target.value)}>
            {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" disabled={loading} onClick={() => setRefresh(value => value + 1)}>Refresh</button>
        </div>
      </header>
      {loading && (
        <div role="status" aria-label="Loading viewer requests">
          <div aria-hidden="true" className="space-y-3">
            {!response && (
              <div className="site-analytics-totals">
                {Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton width="60%" height={13} />
                    <Skeleton width="28%" height={28} />
                  </div>
                ))}
              </div>
            )}
            {data ? <Skeleton width={104} height={10} /> : <Skeleton height={200} />}
          </div>
        </div>
      )}
      {error && <p role="alert" className="site-analytics-note">{error}</p>}
      {response && <SummaryCards data={data} capacity={response.capacity} />}
      {data && (
        <>
          {!data.total_requests && <p className="site-analytics-note">No viewer requests have been recorded in this range.</p>}
          <div className="site-analytics-controls">
            <label htmlFor="site-analytics-screen">Screen activity</label>
            <select id="site-analytics-screen" value={screen?.id || ""} onChange={event => setScreenId(event.target.value)}>
              <option value="">All screens</option>
              {data.screens.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
          </div>
          <ActivityChart data={data} screen={screen} />
          <ScreenContribution screens={data.screens} total={data.total_requests}
            selected={screen?.id} onSelect={id => setScreenId(current => current === id ? "" : id)} />
        </>
      )}
    </section>
  );
}
