"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Github,
  Pause,
  Play,
} from "lucide-react";
import { projects, icons, services } from "./projects";
import dynamic from "next/dynamic";
const Cinema = dynamic(() => import("./Cinema"), {
  ssr: false,
  loading: () => <div className="cinema" />,
});
import Activity from "./Activity";
const git = "https://github.com/arafat2020";
const mail = "arafatmannan2019@gmail.com";
function Model({ id }: { id: number }) {
  const Icon = icons[id];
  const [paused, pause] = useState(false);
  return (
    <div
      className={"stage " + (paused ? "paused" : "")}
      style={
        {
          "--tone": [257, 172, 209, 340, 32, 195, 80, 263, 200, 165, 228, 316][
            id
          ],
        } as React.CSSProperties
      }
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--turn",
          ((e.clientX - r.left) / r.width - 0.5) * 36 + "deg",
        );
        e.currentTarget.style.setProperty(
          "--tilt",
          ((e.clientY - r.top) / r.height - 0.5) * 16 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--turn");
        e.currentTarget.style.removeProperty("--tilt");
      }}
    >
      <div className="halo" />
      <div className="orbit" />
      <div className="orbit small" />
      {id === 8 ? (
        <div className="sphere">
          {Array.from({ length: 12 }, (_, n) => (
            <i key={n} style={{ animationDelay: -n * 0.67 + "s" }} />
          ))}
        </div>
      ) : (
        <div className="float" aria-hidden>
          <div className="stack" key={id}>
            {[0, 1, 2, 3].map((n) => (
              <div
                className="plate"
                key={n}
                style={{ transform: "translateZ(" + (n - 1.5) * 0.3 + "em)" }}
              >
                <div className="edge" />
                <div className="edge side" />
                {n === 3 ? (
                  <>
                    <Icon strokeWidth={1.45} />
                    <i />
                    <i />
                    <i />
                    <i />
                  </>
                ) : (
                  <b />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <button
        className="pause"
        aria-label={paused ? "Resume motion" : "Pause motion"}
        onClick={() => pause(!paused)}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </div>
  );
}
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
  if (page === "home")
    return (
      <main className="studio">
        <div className="split">
          <section>
            <Link href="/about" className="bio">
              <div className="avatar" />
              <small>
                Arafat Mannan
                <br />
                Full-stack developer
              </small>
            </Link>
            <h1>
              Hey, I’m
              <br />
              <strong>Arafat.</strong>
            </h1>
            <p>
              I build interactive web apps, developer tools and the systems that
              power them.
            </p>
            <div className="actions">
              <Link className="primary" href="/project">
                Explore work <ArrowRight />
              </Link>
              <a className="secondary" href={git}>
                <Github /> GitHub <ArrowUpRight />
              </a>
            </div>
          </section>
          <Cinema id={7} />
        </div>
        <footer>
          © Arafat Mannan <Link href="/github">GitHub activity ↗</Link>
        </footer>
      </main>
    );
  if (page === "github")
    return (
      <main>
        <Activity />
      </main>
    );
  if (page === "contacts")
    return (
      <main className="split">
        <section>
          <small>Contact</small>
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
        <Model id={8} />
      </main>
    );
  if (page === "about")
    return (
      <main>
        <div className="split">
          <section>
            <small>About me</small>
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
          <div className="portrait">
            {["Go", "Rust", "C#", "Kotlin", "React", "TypeScript"].map(
              (s, n) => (
                <Link
                  key={s}
                  href={"/project#" + projects[[1, 2, 0, 6, 5, 3][n]][1]}
                  style={{
                    left: 50 + 40 * Math.cos((n * Math.PI) / 3) + "%",
                    top: 50 + 40 * Math.sin((n * Math.PI) / 3) + "%",
                  }}
                >
                  {s}
                </Link>
              ),
            )}
          </div>
        </div>
        <Activity />
      </main>
    );
  if (page === "services")
    return (
      <main className="split">
        <section>
          <small>Services</small>
          <h1>
            What I build<span>.</span>
          </h1>
          {services.map(([s, d, , n], j) => (
            <div key={s}>
              <button
                className="row"
                aria-expanded={i === j}
                onClick={() => select(j)}
              >
                {s}
                <span>{i === j ? "−" : "+"}</span>
              </button>
              {i === j && (
                <div className="desc">
                  <p>{d}</p>
                  <Link href={"/project#" + projects[n][1]}>
                    Explore {projects[n][0]} ↗
                  </Link>
                </div>
              )}
            </div>
          ))}
        </section>
        <Model id={services[i][2]} />
      </main>
    );
  return (
    <main>
      <div className="split">
        <section>
          <small>Selected work / 0{i + 1}</small>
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
