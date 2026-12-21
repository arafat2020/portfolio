"use client";
import { useEffect, useRef, useState } from "react";
import BayLoader from "./BayLoader";
import models from "./catalog.json";
type Viewer = {
  start(): void;
  addEventListener(event: string, cb: () => void): void;
  setCameraEasing(easing: string): void;
};
type Client = new (
  version: string,
  el: HTMLIFrameElement,
) => {
  init(
    uid: string,
    opts: { success(api: Viewer): void; error(): void; [key: string]: unknown },
  ): void;
};
let script: Promise<Client> | undefined;
function api() {
  if (!script)
    script = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js";
      tag.onload = () =>
        resolve(
          (window as unknown as Window & { Sketchfab: Client }).Sketchfab,
        );
      tag.onerror = () => {
        script = undefined;
        tag.remove();
        reject();
      };
      document.head.appendChild(tag);
    });
  return script;
}
export default function SketchModel({
  index,
  local,
}: {
  index: number;
  local: () => void;
}) {
  const model = models[index],
    frame = useRef<HTMLIFrameElement>(null);
  const [stage, set] = useState("Connecting to Sketchfab");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let alive = true;
    const error = () => {
      if (alive) set("failed");
    };
    api()
      .then((Client) => {
        if (!alive || !frame.current) return;
        set("Opening viewer");
        const client = new Client("1.12.1", frame.current);
        client.init(model.uid, {
          autostart: 1,
          preload: 1,
          ui_hint: 0,
          ui_infos: 0,
          ui_help: 0,
          ui_stop: 0,
          scrollwheel: 1,
          autospin: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 0
            : 0.08,
          success(viewer) {
            if (!alive) return;
            set("Loading scene");
            viewer.addEventListener("viewerready", () => {
              if (!alive) return;
              set("ready");
              viewer.setCameraEasing?.("easeInOutCubic");
            });
            viewer.start();
          },
          error,
        });
      })
      .catch(error);
    return () => {
      alive = false;
    };
  }, [model, attempt]);
  return (
    <div className="cinema remote">
      <iframe
        title={model.title + " by " + model.author}
        key={attempt}
        ref={frame}
        allow="autoplay; fullscreen; xr-spatial-tracking"
        allowFullScreen
      />
      {stage === "failed" ? (
        <div className="bayLoader">
          <b>Viewer unavailable</b>
          <button
            onClick={() => {
              set("Reconnecting");
              retry((x) => x + 1);
            }}
          >
            Retry
          </button>
          <button onClick={local}>Use local model</button>
        </div>
      ) : (
        stage !== "ready" && <BayLoader name={model.title} stage={stage} />
      )}
      <div className="credit">
        <a href={model.url} target="_blank" rel="noreferrer">
          {model.title} ↗
        </a>{" "}
        by <a href={model.profile}>{model.author}</a> ·{" "}
        <a href={model.license}>CC BY 4.0</a>
      </div>
    </div>
  );
}
