"use client";
import { useRef, useEffect, useState } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import catalog from "./catalog.json";
import BayLoader from "./BayLoader";

const pitch = 8,
  clamp = T.MathUtils.clamp;
type Props = {
  index: number;
  names: string[];
  walk: boolean;
  close: boolean;
  onBay: (i: number) => void;
  fallback: () => void;
};
async function loadBay(i: number, progress: (event: ProgressEvent) => void) {
  const { file, yaw } = catalog[i];
  const { scene: model } = await new GLTFLoader().loadAsync(
    `/models/${file}.glb`,
    progress,
  );
  // The draft uses flat diffuse paint. Give the hull a brushed metal finish
  // while preserving the artist's wire, lens and lamp colors.
  if (file === "final-draft") {
    const finished = new Set<T.MeshStandardMaterial>();
    model.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      const mat = part.material;
      if (
        !(mat instanceof T.MeshStandardMaterial) ||
        finished.has(mat) ||
        /lamp|wire|light/.test(mat.name)
      )
        return;
      finished.add(mat);
      mat.metalness = 0.72;
      mat.roughness = 0.36;
      mat.color.multiplyScalar(0.48);
    });
  }
  model.rotation.y += T.MathUtils.degToRad(yaw);
  const bounds = new T.Box3().setFromObject(model, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const scale = Math.min(5.05 / size.y, 5.45 / size.x, 4.8 / size.z);
  const scene = new T.Group();
  scene.scale.setScalar(scale);
  model.position.sub(
    new T.Vector3(center.x, bounds.min.y + 2.57 / scale, center.z),
  );
  scene.add(model);
  return scene;
}
function dispose(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      for (const value of Object.values(o.material)) {
        if (value instanceof T.Texture) value.dispose();
      }
      o.material.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
    }
  });
}
function dock(scene: T.Scene, names: string[], textures: T.Texture[]) {
  const batches = new Map<number, T.Matrix4[]>();
  function beam(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.z = angle;
    obj.updateMatrix();
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color)!.push(obj.matrix);
  }
  const steel = 0x253342,
    black = 0x101923,
    orange = 0xd17a2a,
    white = 0xc3efff;
  const wall = new T.TextureLoader().load("/fleet/dock.webp");
  wall.colorSpace = T.SRGBColorSpace;
  textures.push(wall);
  const floor = new T.TextureLoader().load("/fleet/metal.webp");
  floor.wrapS = floor.wrapT = T.RepeatWrapping;
  floor.repeat.set(12, 4);
  textures.push(floor);
  const ground = new T.Mesh(
    new T.BoxGeometry(60, 0.2, 20),
    new T.MeshStandardMaterial({
      map: floor,
      color: 0x617384,
      roughness: 0.4,
      metalness: 0.6,
      bumpMap: floor,
      bumpScale: 0.01,
    }),
  );
  ground.position.set(20, -2.81, 4);
  scene.add(ground);
  beam(black, 20, 5.6, 4, 60, 0.3, 20);
  for (const z of [3, 3.1, 7, 7.1, 11])
    beam(orange, 20, -2.7, z, 56, 0.01, 0.036);
  for (let i = 0; i <= names.length; i++) {
    const x = i * pitch,
      l = x - 4;
    beam(steel, l, 1, 0, 0.51, 9, 5);
    beam(black, l, 1, 2.55, 0.74, 9, 0.2);
    beam(orange, l, -1.9, 2.67, 0.41, 1.6, 0.04);
    beam(white, l, 1, 2.67, 0.08, 3, 0.05);
    beam(steel, l, 5, 4, 0.69, 0.6, 20);
    beam(steel, l, 1, 12, 0.84, 9, 0.8);
    if (i === names.length) break;
    const backdrop = new T.Mesh(
      new T.PlaneGeometry(8, 9),
      new T.MeshBasicMaterial({ map: wall, color: 0x889baa }),
    );
    backdrop.position.set(x, 1, -4);
    scene.add(backdrop);
    for (const s of [-1, 1]) {
      beam(steel, x + s * 3, 3.9, 2, 0.25, 3, 0.4, s * -0.85);
      for (const y of [-1, 0.7, 2.5]) {
        beam(steel, x + s * 3.42, y, 0.15, 1.1, 0.12, 4.7);
        for (let j = 0; j < 6; j++)
          beam(
            black,
            x + s * 2.91,
            y + 0.18,
            2.47 - j * 0.85,
            0.029,
            0.41,
            0.029,
          );
        beam(orange, x + s * 2.91, y + 0.38, 0.15, 0.036, 0.035, 4.72);
        beam(white, x + s * 3.43, y - 0.085, 2.43, 0.8, 0.04, 0.05);
      }
      for (let j = 0; j < 3; j++) {
        const cable = new T.CatmullRomCurve3([
          new T.Vector3(x + s * (1 + j * 0.18), 5, 1),
          new T.Vector3(x + s * 2, 2.5 + j * 0.24, 1),
          new T.Vector3(x + s * 3.6, 3, 1),
        ]);
        scene.add(
          new T.Mesh(
            new T.TubeGeometry(cable, 20, 0.034, 6),
            new T.MeshBasicMaterial({ color: black }),
          ),
        );
      }
    }
    for (let j = 0; j < 16; j++) {
      beam(j % 2 ? black : orange, l + j * 0.5, -2.68, 2.65, 0.45, 0.04, 0.23);
      beam(steel, l + j * 0.5, -2.7, 5, 0.014, 0.01, 4);
    }
    for (const z of [1, 5, 9]) {
      beam(steel, x, 4.3, z, 8, 0.35, 0.35);
      beam(white, x, 4.11, z, 5, 0.04, 0.18);
    }
    const label = document.createElement("canvas");
    label.width = 768;
    label.height = 128;
    const ctx = label.getContext("2d")!;
    ctx.fillStyle = "#111d26";
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = "#ffaf57";
    ctx.font = "bold 78px monospace";
    ctx.textAlign = "center";
    ctx.fillText("0" + (i + 1) + " / " + names[i].toUpperCase(), 384, 92);
    const tex = new T.CanvasTexture(label);
    tex.colorSpace = T.SRGBColorSpace;
    textures.push(tex);
    const sign = new T.Mesh(
      new T.PlaneGeometry(3, 0.5),
      new T.MeshBasicMaterial({ map: tex }),
    );
    sign.position.set(x, 3.1, 1);
    scene.add(sign);
    const pad = new T.Mesh(
      new T.CylinderGeometry(2.43, 2.53, 0.15, 64),
      new T.MeshStandardMaterial({ color: black }),
    );
    pad.position.set(x, -2.65, 0);
    scene.add(pad);
  }
  // The service aisle is enclosed even when facing away from the machines.
  beam(black, 20, 1, 13, 50, 9, 0.4);
  for (const x of [-4.6, 44.6]) {
    beam(steel, x, 1, 4, 0.4, 9, 18);
    const side = x < 0 ? 1 : -1;
    for (const z of [3, 6, 9, 12]) {
      beam(black, x + side * 0.25, 1, z, 0.2, 9, 0.42);
      beam(white, x + side * 0.37, 1, z, 0.03, 2.4, 0.09);
    }
    beam(orange, x + side * 0.21, -1.7, 7, 0.04, 0.2, 12);
  }
  for (let i = 0; i < names.length; i++) {
    const x = i * pitch;
    for (let j = 0; j < 20; j++)
      beam(steel, x, -2.53 + j * 0.3, 12.64, 6.9, 0.27, 0.2);
    beam(orange, x, -1.64, 12.5, 6.9, 0.15, 0.09);
    beam(white, x, 3.66, 12.37, 4.7, 0.09, 0.11);
    for (const sign of [-1, 1]) {
      beam(black, x + sign * 3.4, 0.3, 12.4, 0.24, 6.4, 0.32);
      beam(orange, x + sign * 3.2, -2.1, 12.1, 0.2, 1.3, 0.2);
    }
  }
  batches.forEach((list, color) => {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      color === white
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({
            color,
            metalness: 0.52,
            roughness: 0.55,
          }),
      list.length,
    );
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
  });
}
export default function Hall(props: Props) {
  const touch = useRef("");
  const latest = useRef(props);
  latest.current = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [progress, report] = useState<Record<number, number>>({});
  const [ready, setReady] = useState<number[]>([]);
  useEffect(() => {
    const el = canvas.current!,
      { names } = latest.current;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: el, antialias: true });
    } catch {
      latest.current.fallback();
      return;
    }
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(50, 1, 0.05, 80);
    scene.background = new T.Color(0x142532);
    scene.fog = new T.FogExp2(0x1b3141, 0.046);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const gen = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = gen.fromScene(room);
    scene.environment = env.texture;
    room.dispose();
    gen.dispose();
    scene.add(new T.HemisphereLight(0xd2efff, 0x735345, 1.6));
    for (const [x, z, color, power] of [
      [-3, 4, 0xffecda, 3],
      [2, -4, 0x9bdfff, 5],
      [4, 1, 0xffad60, 1.4],
    ]) {
      const key = new T.DirectionalLight(color, power);
      key.position.set(x, 4, z);
      scene.add(key);
    }
    const textures: T.Texture[] = [];
    dock(scene, names, textures);
    const models = new Map<number, T.Group>(),
      pending = new Set<number>();
    let dead = false;
    function load(i: number) {
      if (!names[i] || pending.has(i) || models.has(i)) return;
      pending.add(i);
      loadBay(i, (event) => {
        if (dead || !event.total) return;
        const percent = Math.min(
          100,
          Math.floor((event.loaded * 100) / event.total),
        );
        report((old) => (old[i] === percent ? old : { ...old, [i]: percent }));
      })
        .then((m) => {
          if (dead) {
            dispose(m);
            return;
          }
          models.set(i, m);
          scene.add(m);
          m.position.x = i * pitch;
          setReady((old) => [...old, i]);
        })
        .catch(() => {
          if (!dead && i === latest.current.index) latest.current.fallback();
        })
        .finally(() => pending.delete(i));
    }
    let w = 1,
      h = 1;
    const resize = new ResizeObserver(() => {
      w = el.clientWidth || 1;
      h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
    });
    resize.observe(el);
    const keys = new Set<string>(),
      events = new AbortController(),
      opts = { signal: events.signal };
    window.addEventListener("keydown", (e) => keys.add(e.code), opts);
    window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
    window.addEventListener("blur", () => keys.clear(), opts);
    let drag = false,
      yaw = 0,
      tilt = 0,
      zoom = 0,
      px = 0,
      py = 0,
      step = 0;
    el.addEventListener(
      "pointerdown",
      (e) => {
        drag = true;
        el.setPointerCapture(e.pointerId);
      },
      opts,
    );
    el.addEventListener("lostpointercapture", () => (drag = false), opts);
    el.addEventListener(
      "pointermove",
      (e) => {
        px = e.offsetX / w - 0.5;
        py = e.offsetY / h - 0.5;
        if (!drag) return;
        yaw -= e.movementX * 0.006;
        tilt = clamp(tilt - e.movementY * 0.005, -0.85, 0.9);
      },
      opts,
    );
    el.addEventListener(
      "wheel",
      (e) => {
        if (latest.current.walk) {
          step -= e.deltaY * 0.005;
        } else if (latest.current.close)
          zoom = clamp(zoom + e.deltaY * 0.004, -2, 4);
        else return;
        e.preventDefault();
        e.stopPropagation();
      },
      { ...opts, passive: false },
    );
    el.addEventListener(
      "dblclick",
      () => {
        yaw = tilt = zoom = 0;
      },
      opts,
    );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = latest.current.index,
      walk = false,
      close = false,
      rail = index * pitch,
      start = rail,
      time = 1,
      last = performance.now(),
      turn = 0,
      look = 0,
      offset = 0;
    cam.position.set(rail - 1, -1.7, 8);
    cam.rotation.order = "YXZ";
    renderer.setAnimationLoop((now) => {
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const a = reduced ? 1 : 1 - Math.exp(-6 * dt),
        p = latest.current;
      if (
        (!p.walk && index !== p.index) ||
        walk !== p.walk ||
        close !== p.close
      ) {
        start = walk ? cam.position.x : rail;
        time = 0;
        index = p.index;
        walk = p.walk;
        close = p.close;
        yaw = tilt = zoom = step = 0;
      }
      if (walk) index = p.index;
      else touch.current = "";
      const dest = index * pitch;
      time = Math.min(1, time + dt / (0.95 + Math.abs(start - dest) * 0.037));
      if (reduced) time = 1;
      rail = T.MathUtils.lerp(start, dest, time * time * (3 - 2 * time));
      const arc =
        Math.sin(Math.PI * time) * Math.min(1, Math.abs(dest - start) / 5);
      turn += (yaw - turn) * a;
      look += (tilt - look) * a;
      offset += ((walk || w < 901 ? 0 : -0.18) - offset) * a;
      cam.setViewOffset(
        w,
        h,
        w * offset,
        walk ? 0 : (close ? -0.025 : 0.028) * h,
        w,
        h,
      );
      const pos = cam.position;
      if (walk) {
        const down = (key: string) => keys.has(key) || touch.current === key;
        const forward =
          (Number(down("KeyW")) - Number(down("KeyS"))) * dt * 5 + step * a;
        step *= 1 - a;
        const side = (Number(down("KeyD")) - Number(down("KeyA"))) * dt * 5;
        pos.x = clamp(
          pos.x + side * Math.cos(turn) - forward * Math.sin(turn),
          -3,
          43,
        );
        pos.z = clamp(
          pos.z - forward * Math.cos(turn) - side * Math.sin(turn),
          2.9,
          11,
        );
        pos.y += (-2.23 - pos.y) * a;
        cam.rotation.set(0.26 + look, turn, 0);
      } else {
        const z = (close ? 4.5 : 9.4) + zoom + arc * 2.4;
        const drift = reduced ? 0 : px * 0.66;
        pos.x +=
          (rail - (close ? 1 : 2.25) + drift + Math.sin(turn) * 2 - pos.x) * a;
        pos.y +=
          ((close ? 0.6 : -1.7) -
            arc * 0.42 +
            (reduced ? 0 : py * 0.48) -
            pos.y) *
          a;
        pos.z += (z - pos.z) * a;
        cam.lookAt(
          rail + Math.sign(dest - start) * arc * 2.8,
          (close ? 0.63 : 0) + look * 2,
          0,
        );
      }
      const near = clamp(Math.round(pos.x / pitch), 0, 5);
      if (walk && near !== index) p.onBay(near);
      load(index);
      if (models.has(index) && !pending.size) {
        for (const i of [near, near + 1, near - 1]) {
          load(i);
          if (pending.size) break;
        }
      }
      models.forEach((m, i) => {
        m.visible = Math.abs(pos.x - i * pitch) < (walk ? 25 : 13);
        m.rotation.y = walk ? 0 : turn;
      });
      renderer.render(scene, cam);
    });
    return () => {
      dead = true;
      events.abort();
      resize.disconnect();
      renderer.setAnimationLoop(null);
      dispose(scene);
      textures.forEach((t) => t.dispose());
      env.dispose();
      renderer.dispose();
    };
  }, []);
  return (
    <div className="hall">
      <canvas ref={canvas} aria-label="Maintenance hangar" />
      {props.walk && (
        <div className="walkPad">
          {["A", "W", "S", "D"].map((key, i) => (
            <button
              key={key}
              aria-label={
                ["Move left", "Move forward", "Move back", "Move right"][i]
              }
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                touch.current = "Key" + key;
              }}
              onLostPointerCapture={() => (touch.current = "")}
            >
              {["←", "↑", "↓", "→"][i]}
            </button>
          ))}
        </div>
      )}
      {!ready.includes(props.index) && (
        <BayLoader
          name={props.names[props.index]}
          stage={
            progress[props.index] === 100 ? "Preparing scene" : "Loading model"
          }
          progress={
            progress[props.index] === 100 ? undefined : progress[props.index]
          }
        />
      )}
    </div>
  );
}
