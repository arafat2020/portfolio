"use client";
import { useEffect, useRef, useState } from "react";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "three";
import { forge } from "./forge";
import { relay, lights } from "./titan";
import { build, colors } from "./world";
import { ZoomIn, ZoomOut, Pause, Play, RotateCcw } from "lucide-react";
const labels = [
  "Backup streams",
  "Threat radar",
  "SSH fleet",
  "Video timeline",
  "Event routing",
  "Live spreadsheet",
  "Vinyl visualizer",
  "Studio",
  "Atlas",
  "Spectre",
  "Nexus",
  "Fortress",
  "Ronin",
  "Echo",
  "Relay dish",
];
export default function Cinema({ id }: { id: number }) {
  const machine = id >= 8,
    accent = machine ? lights[id - 8] : colors[id];
  const mech = machine && id !== 14;
  const [failed, fail] = useState(false);
  const [detail, setDetail] = useState(mech);
  const zoom = useRef(mech),
    invalidate = useRef(() => {});
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false),
    [paused, pause] = useState(false);
  const reset = useRef(() => {});
  const stop = useRef(false),
    yaw = useRef(0);
  useEffect(() => {
    const el = canvas.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    stop.current = reduced.matches;
    pause(stop.current);
    yaw.current = 0;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
      });
    } catch {
      fail(true);
      return;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34, 1, 0.1, 80);
    let closed = false;
    const { root, ticks } = mech
      ? { root: new T.Group(), ticks: [] as ((t: number) => void)[] }
      : machine
        ? relay()
        : build(id);
    let atlas: T.Texture | undefined;
    function release(group: T.Object3D) {
      group.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          if (o.material.map !== atlas) o.material.map?.dispose();
          o.material.dispose();
        }
      });
    }
    if (mech) {
      new T.TextureLoader()
        .loadAsync("/fleet/metal.webp")
        .then(async (texture) => {
          if (closed) {
            texture.dispose();
            return;
          }
          atlas = texture;
          atlas.anisotropy = Math.min(
            8,
            renderer.capabilities.getMaxAnisotropy(),
          );
          atlas.colorSpace = T.SRGBColorSpace;
          atlas.flipY = false;
          const asset = await forge(labels[id], id - 8, atlas);
          if (closed) {
            release(asset.scene);
            return;
          }
          root.add(asset.scene);
          ticks.push(asset.tick);
          invalidate.current();
          setActive(true);
        })
        .catch(() => {
          if (!closed) fail(true);
        });
    }
    scene.add(
      root,
      new T.HemisphereLight(
        0xeaeaff,
        machine ? 0x454c53 : 0x8467ed,
        machine && id !== 14 ? 1 : 2.3,
      ),
    );
    const key = new T.DirectionalLight(0xffecff, 3);
    key.position.set(4, 7, 3);
    let env: T.WebGLRenderTarget | undefined;
    if (machine && id !== 14) {
      const room = new RoomEnvironment();
      const pmrem = new T.PMREMGenerator(renderer);
      env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.37;
      key.intensity = 2.6;
      key.color.set(0xcfe5ff);
      room.dispose();
      pmrem.dispose();
      key.position.set(-4, 5, 4);
    }
    if (id === 7 || (machine && id !== 14)) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.normalBias = 0.012;
      key.shadow.bias = -0.0003;
      root.traverse((o) => {
        if (o instanceof T.Mesh && o.material.isMeshStandardMaterial) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
    }
    scene.add(key);
    const rim = new T.DirectionalLight(machine ? 0x99dcff : 0x9966ff, 5);
    rim.position.set(-4, 3, -4);
    if (mech) {
      rim.position.set(3, 4, -3);
      rim.intensity = 9;
      const warm = new T.DirectionalLight(0xffaf68, 2.1);
      warm.position.set(-4, -1, -3);
      scene.add(warm);
    }
    scene.add(rim);
    const light = new T.PointLight(accent, machine ? 0.6 : 14);
    light.position.set(-2, 1, 2);
    scene.add(light);
    const home = id === 7;
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dirty = true;
    });
    resize.observe(el);
    let drag = false,
      start = 0,
      x = 0,
      y = 0,
      time = 0,
      last = performance.now(),
      frame = 0,
      dirty = true;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      drag = true;
      start = e.clientX;
    };
    el.onpointerup = el.onpointercancel = () => (drag = false);
    el.onpointermove = (e) => {
      if (drag) {
        yaw.current += (e.clientX - start) * 0.009;
        start = e.clientX;
        dirty = true;
      } else if (!stop.current) {
        x = e.offsetX / el.clientWidth - 0.5;
        y = e.offsetY / el.clientHeight - 0.5;
      }
    };
    el.onpointerleave = () => {
      x = y = 0;
    };
    invalidate.current = () => {
      dirty = true;
    };
    reset.current = () => {
      zoom.current = mech;
      setDetail(mech);
      yaw.current = x = y = 0;
      dirty = true;
    };

    const lost = () => setActive(false);
    el.addEventListener("webglcontextlost", lost);
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (stop.current && !dirty) return;
      dirty = false;
      if (!stop.current)
        time += T.MathUtils.clamp((now - last) * 0.001, 0, 0.05);
      last = now;
      const intro = reduced.matches || stop.current ? 0 : Math.exp(-time * 2);
      const distance =
        (home
          ? Math.max(7.4, 15 / camera.aspect)
          : machine
            ? zoom.current
              ? Math.max(
                  id === 13 || id === 9 ? 6.28 : 5.68,
                  5.96 / camera.aspect,
                )
              : Math.max(10.35, 10 / camera.aspect)
            : Math.max(10.9, 11.4 / camera.aspect)) *
        (1 + intro * 0.27);
      const a =
        (mech
          ? [-0.49, 0.41, -0.36, 0.38, -0.34, 0.38][id - 8]
          : machine
            ? -0.46
            : home
              ? 0.43
              : 0.28) +
        yaw.current +
        x * 0.47 +
        Math.sin(time * 0.38) * 0.075 +
        intro * 0.56;
      const elevation =
        (machine
          ? id === 14
            ? 0.08
            : zoom.current
              ? id === 11
                ? -0.108
                : -0.187
              : 0.01
          : id === 1
            ? 0.9
            : id === 5 || id === 4
              ? 0.57
              : home
                ? 0.36
                : 0.25) -
        y * 0.3;
      camera.position.setFromSphericalCoords(
        distance,
        Math.PI / 2 - elevation,
        a,
      );
      if (zoom.current) camera.position.y += 0.94;
      camera.lookAt(
        machine ? intro * 0.48 : 0,
        zoom.current ? 0.94 : home ? 0.08 : 0,
        0,
      );
      ticks.forEach((f) => f(time));
      renderer.render(scene, camera);
    }
    draw(last);
    if (!mech) setActive(true);
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();

      el.onpointermove =
        el.onpointerdown =
        el.onpointerup =
        el.onpointercancel =
        el.onpointerleave =
          null;
      release(root);
      el.removeEventListener("webglcontextlost", lost);
      atlas?.dispose();
      env?.dispose();
      key.shadow.dispose();
      renderer.dispose();
    };
  }, [id, machine, accent, mech]);
  return (
    <div
      className="cinema"
      style={{ "--accent": accent } as React.CSSProperties}
    >
      <canvas
        ref={canvas}
        aria-label={labels[id]}
        style={{
          backgroundImage: active ? "none" : "url(/scene-" + id + ".png)",
        }}
      />
      <div className="tools">
        <small>{labels[id]}</small>
        {mech && !active && (
          <span role="status">
            {failed ? "Still preview" : "Loading model…"}
          </span>
        )}
        {active && (
          <>
            <span>Drag to rotate</span>
            {machine && id !== 14 && (
              <button
                aria-label={detail ? "Full body" : "Inspect armor"}
                onClick={() => {
                  zoom.current = !detail;
                  setDetail(!detail);
                  invalidate.current();
                }}
              >
                {detail ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
              </button>
            )}
            <button aria-label="Reset camera" onClick={() => reset.current()}>
              <RotateCcw size={16} />
            </button>
            <button
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => {
                stop.current = !paused;
                pause(!paused);
              }}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
