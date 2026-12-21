"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import BayLoader from "./BayLoader";
import SketchModel from "./SketchModel";
import { projects } from "./projects";
export const Cinema = dynamic(() => import("./Cinema"), {
  ssr: false,
  loading: () => (
    <div className="cinema">
      <BayLoader name="Titan Protocol" stage="Starting renderer" />
    </div>
  ),
});
const HangarFX = dynamic(() => import("./HangarFX"), { ssr: false });
const units = [
  [
    "Atlas",
    "Backend engineering",
    "C#  /  .NET  /  NestJS",
    "I build services that handle scheduled work, from rotating credentials to running database backups.",
    [0, 4],
  ],
  [
    "Spectre",
    "Frontend development",
    "React  /  TypeScript  /  Next.js",
    "I turn dense data into interfaces people can explore, from editable spreadsheets to interactive charts.",
    [5],
  ],
  [
    "Nexus",
    "Distributed systems",
    "Kafka  /  NestJS  /  Nx",
    "I use events to connect independent services. In my chat platform, Kafka carries messages between services.",
    [4],
  ],
  [
    "Fortress",
    "Database management",
    "C#  /  Storage  /  Automation",
    "I design tools for managing database instances, scheduling backups and checking the integrity of stored files.",
    [0],
  ],
  [
    "Ronin",
    "Systems programming",
    "Rust  /  Go  /  OpenSSH",
    "I build terminal tools that make it easier to manage remote hosts and understand activity on individual machines.",
    [2, 1],
  ],
  [
    "Echo",
    "Creative development",
    "Kotlin  /  FFmpeg  /  WebCodecs",
    "I work with sound and moving images, from native audio playback to a compiler for video editing scripts.",
    [3, 6],
  ],
] as const;
export function Fleet() {
  const [index, set] = useState(0);
  const [remote, setRemote] = useState(false);
  const [inspect, setInspect] = useState(false);

  useEffect(() => {
    const read = () => {
      const n = units.findIndex(
        (u) => u[0].toLowerCase() === location.hash.slice(1),
      );
      if (n >= 0) set(n);
    };
    read();
    let lock = 0;
    const wheel = (e: WheelEvent) => {
      if (
        (e.target instanceof Element && !!e.target.closest(".cinema")) ||
        innerWidth < 901 ||
        innerHeight < 700 ||
        Math.abs(e.deltaY) < 14 ||
        e.ctrlKey
      )
        return;
      if (document.documentElement.scrollHeight > innerHeight + 2) return;
      e.preventDefault();
      if (performance.now() < lock) return;
      lock = performance.now() + 750;
      set((i) => Math.max(0, Math.min(5, i + Math.sign(e.deltaY))));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        set((i) => (i + (e.key === "ArrowRight" ? 1 : 5)) % 6);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
    };
  }, []);
  useEffect(() => {
    if (index || location.hash)
      history.replaceState(
        history.state,
        "",
        "#" + units[index][0].toLowerCase(),
      );
  }, [index]);
  const [name, job, tools, copy, work] = units[index];
  return (
    <main className={inspect ? "fleet inspecting" : "fleet"}>
      {!inspect && (
        <div
          className="hangarShot"
          role="img"
          aria-label={name + " in the maintenance hangar"}
          key={name}
          style={{
            backgroundImage: "url(/fleet/" + name.toLowerCase() + ".webp)",
          }}
        />
      )}
      <div className="split">
        <section aria-live="polite">
          <small>Expertise fleet　 /　 Bay 0{index + 1}</small>
          <h1>
            {name}
            <span>–0{index + 1}</span>
          </h1>
          <h2>{job}</h2>
          <p>{copy}</p>
          <small>{tools}</small>
          <div className="actions">
            {work.map((n) => (
              <Link
                className="secondary"
                key={n}
                href={"/project#" + projects[n][1]}
              >
                {projects[n][0]} <ArrowUpRight />
              </Link>
            ))}
          </div>
        </section>
        <aside>
          {inspect && (
            <>
              <div className="viewChoice">
                <button aria-pressed={!remote} onClick={() => setRemote(false)}>
                  Local 3D
                </button>
                <button aria-pressed={remote} onClick={() => setRemote(true)}>
                  Sketchfab ↗
                </button>
              </div>
              {remote ? (
                <SketchModel
                  key={index}
                  index={index}
                  local={() => setRemote(false)}
                />
              ) : (
                <Cinema key={index} id={8 + index} />
              )}
            </>
          )}
          <button
            className="changeView secondary"
            onClick={() => setInspect(!inspect)}
          >
            {inspect ? "Return to hangar" : "Inspect in 3D"} <ArrowRight />
          </button>
        </aside>
      </div>
      <div className="bays">
        {units.map(([label, field], n) => (
          <button
            key={label}
            aria-pressed={n === index}
            onClick={() => {
              set(n);
            }}
          >
            <b>
              0{n + 1}　{label}
            </b>
            <br />
            {field}
          </button>
        ))}
      </div>
    </main>
  );
}
export function Hangar() {
  const [still, toggle] = useState(false),
    [sound, audio] = useState(false);
  const context = useRef<AudioContext>();
  useEffect(() => {
    toggle(matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => {
      context.current?.close();
    };
  }, []);
  function hum() {
    if (context.current) {
      context.current.close();
      context.current = undefined;
      audio(false);
      return;
    }
    const ctx = (context.current = new AudioContext());
    for (const hz of [48, 49, 96, 144, 193]) {
      const o = ctx.createOscillator(),
        v = ctx.createGain();
      o.frequency.value = hz;
      v.gain.value = 0;
      v.gain.linearRampToValueAtTime(0.024, ctx.currentTime + 1.6);
      o.connect(v).connect(ctx.destination);
      o.start();
    }
    audio(true);
  }
  return (
    <main className={"hangar" + (still ? " still" : "")}>
      <div className="bayArt" aria-hidden>
        <div className="ignition" />
        <div className="mist" />
        {!still && <HangarFX />}
        {Array.from({ length: 64 }, (_, j) => (
          <i
            className="spark"
            key={j}
            style={{
              left: ((j * 71) % 99) + "%",
              top: ((j * 37) % 100) + "%",
              animationDelay: -j * 0.79 + "s",
              animationDuration: 3 + (j % 6) + "s",
            }}
          />
        ))}
      </div>
      <section>
        <small>
          <i /> Full-stack developer
        </small>
        <h1>
          Arafat
          <br />
          Mannan<span>.</span>
        </h1>
        <p>
          I build developer tools, web applications and distributed systems.
        </p>
        <div className="actions">
          <Link className="primary" href="/services">
            Enter the hangar <ArrowRight />
          </Link>
          <Link className="secondary" href="/project">
            Projects <ArrowUpRight />
          </Link>
        </div>
      </section>
      <footer>
        <Link href="/services#atlas">
          <b>01</b>　 ATLAS　 /　 BACKEND ENGINEERING
        </Link>
        <div>
          <button aria-label="Ambient sound" aria-pressed={sound} onClick={hum}>
            {sound ? <Volume2 /> : <VolumeX />} Sound {sound ? "on" : "off"}
          </button>
          <button
            aria-label={still ? "Play" : "Pause"}
            onClick={() => toggle(!still)}
          >
            {still ? <Play /> : <Pause />}
          </button>
        </div>
      </footer>
    </main>
  );
}
