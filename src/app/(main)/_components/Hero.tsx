"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowUpRight, ArrowRight, ArrowLeft, Github } from "lucide-react";
import { projects } from "./projects";
import { Cinema, Hangar, Fleet } from "./Fleet";
import Activity from "./Activity";
const git = "https://github.com/arafat2020";
const mail = "arafatmannan2019@gmail.com";
export default function Studio({ page = "home" }: { page?: string }) {
  const [i, select] = useState(0);
  useEffect(() => {
    if (page !== "project") return;
    const read = () =>
      select(
        Math.max(
          0,
          projects.findIndex((p) => p[1] === location.hash.slice(1)),
        ),
      );
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [page]);
  const [title, slug, stack, summary, detail] = projects[i];
  function choose(j: number) {
    select(j);
    history.replaceState(null, "", "#" + projects[j][1]);
  }
  if (page === "home") return <Hangar />;
  if (page === "github")
    return (
      <main>
        <Activity />
      </main>
    );
  if (page === "contacts")
    return (
      <main className="split contact">
        <section>
          <small>Communications / Coastal relay</small>
          <h1>
            Let’s talk<span>.</span>
          </h1>
          <a href={"mailto:" + mail}>{mail}</a>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              location.href =
                "mailto:" +
                mail +
                "?subject=" +
                encodeURIComponent("Portfolio inquiry from " + f.get("name")) +
                "&body=" +
                encodeURIComponent(f.get("message") + "\n\n" + f.get("email"));
            }}
          >
            <input
              required
              name="name"
              placeholder="Your name"
              aria-label="Name"
            />
            <input
              required
              type="email"
              name="email"
              aria-label="Email"
              placeholder="Email address"
            />
            <textarea
              required
              name="message"
              aria-label="Message"
              placeholder="Tell me about your project"
            />
            <button className="primary">
              Open email draft <ArrowUpRight />
            </button>
          </form>
          <a href={git}>GitHub ↗</a>　
          <a href="https://www.linkedin.com/in/arafat-mannan-8661a3288/">
            LinkedIn ↗
          </a>
        </section>
        <Cinema id={14} />
      </main>
    );
  if (page === "about")
    return (
      <main>
        <div className="split">
          <section>
            <small>Pilot profile / Engineer</small>
            <h1>
              Arafat Mannan<span>.</span>
            </h1>
            <p>
              I build web applications and the tools behind them. My work ranges
              from database automation in C# to terminal interfaces in Rust and
              native audio on Android.
            </p>
            <h2>Project timeline</h2>
            {[4, 5, 0, 3, 1, 2, 6].map((n, j) => (
              <Link className="row" key={n} href={"/project#" + projects[n][1]}>
                <small>
                  {
                    [
                      "Sep 25",
                      "Oct 25",
                      "Apr 26",
                      "Jun 26",
                      "Sep 26",
                      "Oct 26",
                      "Nov 26",
                    ][j]
                  }
                </small>
                {projects[n][0]} <ArrowUpRight />
              </Link>
            ))}
          </section>
          <aside className="identity">
            <div
              className="portrait"
              role="img"
              aria-label="Arafat Mannan at work"
            />
            <small>Arafat Mannan　 /　 01</small>
            <div className="tabs">
              {["Go", "Rust", "C#", "Kotlin", "React", "TypeScript"].map(
                (s, n) => (
                  <Link
                    key={s}
                    href={"/project#" + projects[[1, 2, 0, 6, 5, 3][n]][1]}
                  >
                    {s} ↗
                  </Link>
                ),
              )}
            </div>
          </aside>
        </div>
        <Activity />
      </main>
    );
  if (page === "services") return <Fleet />;
  return (
    <main>
      <div className="split">
        <section>
          <small>Mission archive / 0{i + 1}</small>
          <h1 className="project">{title}</h1>
          <small>{stack}</small>
          <p>{summary}</p>
          <p>{detail}</p>
          <a className="primary" href={git + "/" + slug}>
            View source <Github />
          </a>
        </section>
        <aside>
          <Cinema key={i} id={i} />
          <div className="controls">
            <button
              aria-label="Previous project"
              onClick={() => choose((i + 6) % 7)}
            >
              <ArrowLeft />
            </button>
            <Link aria-live="polite" href={git + "/" + slug}>
              <small>Source code　0{i + 1} / 07</small>
              {title} ↗
            </Link>
            <button
              aria-label="Next project"
              onClick={() => choose((i + 1) % 7)}
            >
              <ArrowRight />
            </button>
          </div>
        </aside>
      </div>
      <div className="tabs">
        {projects.map(([name], j) => (
          <button key={name} aria-pressed={i === j} onClick={() => choose(j)}>
            {name}
          </button>
        ))}
      </div>
    </main>
  );
}
