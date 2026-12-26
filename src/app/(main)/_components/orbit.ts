import * as T from "three";
export function orbit(
  el: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  root: T.Group,
  initial: boolean,
  paused: () => boolean,
  update: (v: boolean) => void,
) {
  const aim = new T.Vector3(),
    focus = new T.Vector3(),
    cursor = new T.Vector2(),
    ray = new T.Raycaster();
  let drag: number | null = null,
    px = 0,
    py = 0,
    t = 0,
    yaw = 0,
    pitch = 0,
    vx = 0,
    vy = 0,
    hoverX = 0,
    hoverY = 0;
  let turn = 0,
    tilt = 0,
    scale = 1,
    magnify = 1,
    detail = +initial,
    goal = detail,
    idle = performance.now();
  const clamp = T.MathUtils.clamp;
  function preset(close: boolean) {
    goal = +close;
    update(close);
    aim.set(0, 0, 0);
    magnify = 1;
    idle = performance.now();
  }
  function reset() {
    preset(initial);
    yaw = turn + Math.atan2(-Math.sin(turn), Math.cos(turn));
    pitch = vx = vy = hoverX = hoverY = 0;
  }
  el.onpointerdown = (e) => {
    if (drag !== null || e.button !== 0) return;
    drag = e.pointerId;
    el.setPointerCapture(drag);
    px = e.clientX;
    py = e.clientY;
    vx = vy = 0;
    t = idle = performance.now();
  };
  el.onpointermove = (e) => {
    idle = performance.now();
    if (drag === e.pointerId) {
      const dt = clamp((idle - t) / 1000, 0.008, 0.075),
        dx = ((e.clientX - px) * Math.PI * 2) / el.clientWidth,
        dy = ((e.clientY - py) * 3) / el.clientHeight;
      yaw += dx;
      pitch = clamp(pitch + dy, -0.88, 1.14);
      vx = clamp(vx * 0.45 + (0.55 * dx) / dt, -4, 4);
      vy = clamp(vy * 0.45 + (0.55 * dy) / dt, -2, 2);
      px = e.clientX;
      py = e.clientY;
      t = idle;
    } else if (drag === null && !paused() && e.pointerType === "mouse") {
      hoverX = (e.offsetX / el.clientWidth - 0.5) * 0.27;
      hoverY = (0.5 - e.offsetY / el.clientHeight) * 0.19;
    }
  };
  el.onpointerup =
    el.onpointercancel =
    el.onlostpointercapture =
      (e) => {
        if (drag !== e.pointerId) return;
        drag = null;
        if (performance.now() - t > 75 || e.type !== "pointerup") vx = vy = 0;
      };
  el.onpointerleave = () => {
    hoverX = hoverY = 0;
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    idle = performance.now();
    magnify = clamp(
      magnify *
        Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -180, 180) * 0.00165),
      goal ? 0.49 : 0.31,
      goal ? 2.4 : 1.35,
    );
  };
  el.addEventListener("wheel", wheel, { passive: false });
  el.ondblclick = (e) => {
    const b = el.getBoundingClientRect();
    cursor.set(
      (2 * (e.clientX - b.left)) / b.width - 1,
      1 - (2 * (e.clientY - b.top)) / b.height,
    );
    ray.setFromCamera(cursor, camera);
    const hit = ray
      .intersectObject(root, true)
      .find(
        (h) =>
          h.object instanceof T.Mesh &&
          h.object.material.isMeshStandardMaterial,
      );
    if (!hit) {
      reset();
      return;
    }
    preset(false);
    aim.copy(hit.point).multiplyScalar(0.87);
    magnify = 0.32;
    vx = vy = 0;
  };
  return {
    preset,
    reset,
    step(dt: number) {
      const still = paused();
      if (drag === null) {
        if (still) vx = vy = 0;
        yaw += vx * dt;
        pitch = clamp(pitch + vy * dt, -0.88, 1.14);
        vx *= Math.exp(-6.6 * dt);
        vy *= Math.exp(-7 * dt);
        if (!still && performance.now() - idle > 3600) yaw += 0.055 * dt;
      }
      const ease = (v: number, target: number, rate = 9) =>
        still ? target : T.MathUtils.damp(v, target, rate, dt);
      const a = turn,
        b = tilt,
        c = detail,
        d = scale,
        moving = !focus.equals(aim);
      turn = ease(turn, yaw + hoverX, drag === null ? 10 : 18);
      tilt = ease(tilt, pitch + hoverY, drag === null ? 10 : 18);
      detail = ease(detail, goal, 7);
      scale = ease(scale, magnify, 9);
      focus.lerp(aim, still ? 1 : 1 - Math.exp(-8 * dt));
      return {
        turn,
        tilt,
        detail,
        scale,
        focus,
        changed:
          moving || a !== turn || b !== tilt || c !== detail || d !== scale,
      };
    },
    dispose() {
      el.removeEventListener("wheel", wheel);
      el.ondblclick =
        el.onpointerdown =
        el.onpointerup =
        el.onlostpointercapture =
        el.onpointermove =
        el.onpointerleave =
        el.onpointercancel =
          null;
    },
  };
}
