"use client";
import { useState, useEffect } from "react";
import saved from "@/repos.json";
const root = "https://api.github.com/users/arafat2020";
export default function Activity() {
  const [repos, set] = useState(saved),
    [search, find] = useState(""),
    [events, update] = useState<
      { created_at: string; type: string; repo: { name: string } }[]
    >([]),
    [live, status] = useState(false);
  useEffect(() => {
    function refresh() {
      fetch(root + "/repos?per_page=100&sort=pushed")
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) {
            set(data);
            status(true);
          }
        })
        .catch(() => status(false));
      fetch(root + "/events/public?per_page=100")
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) update(data);
        })
        .catch(() => {});
    }
    refresh();
    const timer = setInterval(refresh, 900000);
    return () => clearInterval(timer);
  }, []);
  const languages: Record<string, number> = {};
  repos.forEach((r) => {
    if (r.language) languages[r.language] = (languages[r.language] || 0) + 1;
  });
  const results = repos.filter((r) =>
    (r.name + " " + (r.language || ""))
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="activity">
      <small>
        {live ? "GitHub · refreshed" : "GitHub · saved snapshot"} /{" "}
        {repos.length} public repositories
      </small>
      <h1>
        GitHub activity<span>.</span>
      </h1>
      {events.length > 0 && (
        <>
          <small>
            Last 28 days · sampled from the latest 100 public events
          </small>
          <div className="bars">
            {Array.from({ length: 28 }, (_, i) => {
              const date = new Date(Date.now() - (27 - i) * 86400000)
                .toISOString()
                .slice(0, 10);
              const count = events.filter((e) =>
                e.created_at.startsWith(date),
              ).length;
              return (
                <div
                  key={date}
                  title={date + " · " + count + " events"}
                  style={{ height: 6 + Math.min(100, count * 6) }}
                />
              );
            })}
          </div>
          <p>
            {events[0].created_at.slice(0, 10)} ·{" "}
            {events[0].type.replace("Event", "")} · {events[0].repo.name}
          </p>
        </>
      )}
      <div className="tabs">
        {Object.entries(languages)
          .sort((a, b) => b[1] - a[1])
          .map(([l, n]) => (
            <button key={l} onClick={() => find(l)}>
              {l} · {n}
            </button>
          ))}
      </div>
      <input
        type="search"
        aria-label="Search repositories"
        placeholder="Search by repository or language"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      {!results.length && <p>No matching repositories.</p>}
      {results.map((r) => (
        <a
          className="row"
          key={r.name}
          href={"https://github.com/arafat2020/" + r.name}
        >
          {r.name}
          <small>
            {r.language}　★ {r.stargazers_count}
          </small>
        </a>
      ))}
    </section>
  );
}
