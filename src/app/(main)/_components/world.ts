import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const colors = [
  "#a783ff",
  "#50ffbf",
  "#5bbaff",
  "#ff5595",
  "#ffac47",
  "#56eaff",
  "#bdff51",
  "#aa82ff",
];
export function build(id: number) {
  const root = new T.Group(),
    ticks: ((t: number) => void)[] = [];
  const ink = "#15142b",
    metal = "#403b60",
    c = colors[id],
    ice = "#72eaff",
    white = "#eeeaff",
    pi = Math.PI;
  const mats = new Map<string, T.Material>();
  function mat(color: string, lit = false) {
    const key = color + lit;
    if (!mats.has(key))
      mats.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({
              color,
              metalness: 0.27,
              roughness: 0.44,
            }),
      );
    return mats.get(key)!;
  }
  function add(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = root,
  ) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = ink,
    r = 0,
    lit = false,
    parent: T.Object3D = root,
  ) {
    return add(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      mat(color, lit),
      x,
      y,
      z,
      parent,
    );
  }
  function drum(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: string,
    lit = false,
  ) {
    return add(new T.CylinderGeometry(r, r, h, 72), mat(color, lit), x, y, z);
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    color = c,
    t = 0.022,
    flat = false,
  ) {
    const o = add(new T.TorusGeometry(r, t, 8, 96), mat(color, true), x, y, z);
    if (flat) o.rotation.x = pi / 2;
    return o;
  }
  function ball(x: number, y: number, z: number, r: number, color = c) {
    return add(new T.SphereGeometry(r, 18, 12), mat(color, true), x, y, z);
  }
  function path(points: T.Vector3[], color: string, speed = 0.22) {
    const curve = new T.CatmullRomCurve3(points);
    add(
      new T.TubeGeometry(curve, 48, 0.019, 6, false),
      mat(color, true),
      0,
      0,
      0,
    );
    const dot = ball(0, 0, 0, 0.09, white);
    ticks.push((t) => dot.position.copy(curve.getPoint((t * speed) % 1)));
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mode: string,
    angle = 0,
  ) {
    const group = new T.Group();
    root.add(group);
    group.position.set(x, y, z);
    group.rotation.y = angle;
    box(0, 0, 0, w + 0.14, h + 0.14, 0.15, ink, 0.07, false, group);
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const a = canvas.getContext("2d")!;
    a.fillStyle = "#0d0b22";
    a.fillRect(0, 0, 960, 540);
    if (mode === "sun") {
      const g = a.createLinearGradient(0, 0, 0, 530);
      ["#110d3e", "#712dee", "#ff85be", "#201552"].forEach((s, j) =>
        g.addColorStop(j / 3, s),
      );
      a.fillStyle = g;
      a.fillRect(0, 0, 960, 540);
      a.fillStyle = "#ffdfae";
      a.beginPath();
      a.arc(490, 293, 152, 0, pi * 2);
      a.fill();
      for (let j = 0; j < 9; j++) {
        a.fillStyle = "#ff82bd";
        a.fillRect(320, 268 + j * 16, 350, j + 2);
      }
      for (let j = 0; j < 3; j++) {
        a.fillStyle = ["#833ac9", "#4a209a", "#120e3b"][j];
        a.beginPath();
        a.moveTo(0, 540);
        for (let k = 0; k <= 970; k += 10)
          a.lineTo(
            k,
            365 +
              j * 48 -
              Math.abs(k - 480) * 0.38 +
              Math.sin(k * 0.025 + j) * 34 +
              Math.sin(k * 0.09) * 9,
          );
        a.lineTo(960, 540);
        a.fill();
      }
      a.fillStyle = "white";
      for (let k = 0; k < 120; k++)
        a.fillRect((k * 179) % 960, (k * 71) % 185, 3, 3);
    } else {
      a.fillStyle = "#282146";
      a.fillRect(0, 0, 960, 58);
      ["#ff76a0", "#ffcd70", ice].forEach((s, j) => {
        a.fillStyle = s;
        a.beginPath();
        a.arc(34 + j * 31, 29, 9, 0, pi * 2);
        a.fill();
      });
      a.font = "bold 28px monospace";
      a.fillStyle = white;
      a.fillText(mode, 160, 39);
      if (mode === "studio.ts") {
        for (let j = 0; j < 15; j++) {
          let p = 42 + (j % 5) * 34;
          for (let k = 0; k < 3 + (j % 4); k++) {
            a.fillStyle = [ice, c, "#ff88bf", white, "#9873ff"][(k + j) % 5];
            const l = 30 + ((k * 31 + j * 49) % 119);
            a.fillRect(p, 86 + j * 30, l, 12);
            p += l + 18;
          }
        }
      } else {
        a.font = "bold 54px monospace";
        ["$ ssh " + mode, "✓ connected", "CPU  ▂▃▅▂▆▄▇", "> _"].forEach(
          (s, j) => {
            a.fillStyle = j === 1 ? ice : white;
            a.fillText(s, 42, 155 + j * 98);
          },
        );
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    add(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
      0,
      0,
      0.081,
      group,
    );
  }
  if (id === 7) {
    // A floating desk, dual displays, tower and illuminated peripherals.
    box(0, -1.07, 0, 7.4, 0.24, 3.4, metal, 0.11);
    box(0, -1.19, 0, 7.18, 0.08, 3.25, c, 0.04, true);
    box(0, -1.28, 0, 7, 0.15, 3.16, ink, 0.06);
    for (const x of [-2.32, 0.18]) {
      box(x, -0.89, -0.65, 0.99, 0.1, 0.66, ink, 0.05);
      box(x, -0.38, -0.72, 0.17, 1, 0.16, metal);
    }
    panel(-2.32, 0.48, -0.38, 1.88, 1.56, "studio.ts", 0.44);
    panel(0.18, 0.59, -0.62, 2.92, 1.82, "sun", -0.05);
    box(2.66, 0.13, -0.34, 1.23, 2.16, 1.72, ink, 0.09);
    box(2.66, 0.13, 0.53, 1.07, 2.01, 0.035, "#292340");
    for (let j = 0; j < 2; j++) {
      const y = -0.32 + j * 0.91;
      ring(2.66, y, 0.57, 0.39, j ? c : ice, 0.035);
      ring(2.66, y, 0.575, 0.32, c, 0.012);
      ball(2.66, y, 0.58, 0.094, white);
      for (let k = 0; k < 8; k++) {
        const o = box(0, 0, 0.58, 0.062, 0.23, 0.02, metal, 0.01);
        ticks.push((t) => {
          const a = (k * pi) / 4 + t * 2;
          o.position.set(2.66 + 0.2 * Math.sin(a), y + 0.2 * Math.cos(a), 0.58);
          o.rotation.z = -a + 0.45;
        });
      }
    }
    box(2.66, 1.08, 0.56, 0.53, 0.024, 0.02, ice, 0, true);
    box(-0.27, -0.914, 0.86, 3.86, 0.05, 1.27, ink, 0.025);
    box(-0.63, -0.84, 0.84, 2.5, 0.09, 0.94, metal, 0.04);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 14; k++) {
        if (j === 4 && k > 3 && k < 10) continue;
        box(
          -1.74 + k * 0.17 + (j === 4 && k === 3 ? 0.51 : 0),
          -0.765,
          0.5 + j * 0.17,
          j === 4 && k === 3 ? 1.16 : 0.144,
          0.08,
          0.135,
          [ice, c, "#ef9fff", white][(k + j) % 4],
          0.016,
          true,
        );
      }
    const mouse = add(
      new T.SphereGeometry(0.19, 24, 14),
      mat(white),
      1.11,
      -0.84,
      0.87,
    );
    mouse.scale.set(1, 0.64, 1.55);
    drum(-2.85, -0.68, 0.91, 0.27, 0.55, white);
    drum(-2.85, -0.4, 0.91, 0.238, 0.012, "#28162a");
    ring(-3.12, -0.66, 0.91, 0.14, white, 0.045);
  } else if (id === 0) {
    for (let j = 0; j < 4; j++) {
      const y = -1.35 + j * 0.9;
      drum(0, y, 0, 1.58, 0.66, metal);
      drum(0, y + 0.3, 0, 1.595, 0.08, c, true);
      drum(0, y + 0.35, 0, 1.47, 0.045, ink);
      for (let k = 0; k < 8; k++)
        ball(
          1.58 * Math.sin(k * 0.16),
          y,
          1.58 * Math.cos(k * 0.16),
          0.053,
          k < 3 ? ice : c,
        );
    }
    for (let j = 0; j < 3; j++)
      path(
        Array.from(
          { length: 32 },
          (_, k) =>
            new T.Vector3(
              2 * Math.cos(k * 0.16 + j * 2.1),
              k * 0.14 - 2.2,
              2 * Math.sin(k * 0.16 + j * 2.1),
            ),
        ),
        j ? c : ice,
        0.26 + j * 0.04,
      );
  } else if (id === 1) {
    for (let j = 1; j <= 5; j++) ring(0, 0, 0, j * 0.48, c, 0.012, true);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      box(0, 0, 0, 4.8, 0.012, 0.012, metal).rotation.y = a;
      const x = Math.cos(a) * (1 + (j % 4) * 0.4),
        z = Math.sin(a) * (1 + (j % 4) * 0.4);
      const point = ball(x, 0.1, z, 0.09, j === 4 ? "#ff527b" : c);
      ticks.push((t) =>
        point.scale.setScalar(0.85 + 0.5 * Math.cos(t * 2 - a)),
      );
    }
    const sweep = add(
      new T.CircleGeometry(2.4, 48, 0, 1.12),
      new T.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.38,
        side: T.DoubleSide,
      }),
      0,
      0.02,
      0,
    );
    sweep.rotation.x = -pi / 2;
    ticks.push((t) => (sweep.rotation.z = t * 2));
    add(
      new T.IcosahedronGeometry(0.59),
      new T.MeshBasicMaterial({ color: white, wireframe: true }),
      0,
      0.65,
      0,
    );
  } else if (id === 2) {
    panel(0, 0.85, -0.65, 3.6, 2, "fleet-01");
    for (let j = -1; j < 2; j++) {
      const x = j * 1.85;
      for (let k = 0; k < 3; k++) {
        box(x, -1.46 + k * 0.31, 0.85, 1.47, 0.27, 1, metal, 0.05);
        box(x, -1.46 + k * 0.31, 1.36, 0.89, 0.04, 0.03, c, 0, true);
        ball(x + 0.56, -1.46 + k * 0.31, 1.36, 0.047, ice);
      }
      path(
        [
          new T.Vector3(0, -0.17, -0.65),
          new T.Vector3(x, -0.45, -0.22),
          new T.Vector3(x, -0.72, 0.85),
        ],
        ice,
        0.53 + j * 0.1,
      );
    }
  } else if (id === 3) {
    for (let j = -1; j < 2; j++) {
      panel(j * 1.72, j * 0.64, -j * 0.66, 1.64, 1.17, "sun", -0.22 * j);
      for (const sign of [-1, 1])
        for (let k = 0; k < 8; k++)
          box(
            j * 1.72 - 0.73 + k * 0.21,
            j * 0.64 + sign * 0.75,
            -j * 0.66,
            0.12,
            0.095,
            0.04,
            c,
            0,
            true,
          );
    }
    const playhead = box(0, 0, 0, 0.044, 2.22, 0.04, white, 0, true);
    ticks.push((t) => {
      const x = Math.sin(t * 0.84) * 2.45;
      playhead.position.set(x, x * 0.38, 0.64 - x * 0.37);
    });
  } else if (id === 4) {
    drum(0, 0, 0, 0.77, 1.24, metal);
    for (let k = -1; k <= 1; k++) ring(0, k * 0.49, 0, 0.79, c, 0.044, true);
    for (let k = 0; k < 6; k++) {
      const a = (k * pi) / 3,
        x = 2.23 * Math.sin(a),
        z = 2.23 * Math.cos(a),
        y = k % 2 ? 1 : -1;
      box(x, y, z, 0.66, 0.66, 0.66, k % 2 ? metal : "#b45022", 0.11);
      ring(x, y, z, 0.58, k % 2 ? ice : c, 0.018, true);
      path(
        [
          new T.Vector3(0, 0, 0),
          new T.Vector3(x * 0.66, y * 0.2, z * 0.66),
          new T.Vector3(x, y, z),
        ],
        k % 2 ? ice : c,
        0.34 + k * 0.044,
      );
    }
  } else if (id === 5) {
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 7; k++) {
        const o = box(
          (k - 3) * 0.61,
          0,
          (j - 2.5) * 0.61,
          0.54,
          1,
          0.54,
          j === 5 ? c : ["#266daa", "#5dadff", "#675cef"][j % 3],
          0.035,
          j === 5,
        );
        ticks.push((t) => {
          const h =
            0.24 +
            (6 - j) *
              0.24 *
              (1 + 0.86 * Math.sin(t * 1.6 + k * 0.76 + j * 0.69));
          o.scale.y = h;
          o.position.y = h / 2 - 0.99;
        });
      }
  } else {
    const disc = drum(0, 0, 0, 1.74, 0.2, ink);
    disc.rotation.x = pi / 2;
    for (let k = 0; k < 14; k++)
      ring(0, 0, 0.11, 0.58 + k * 0.088, k % 4 ? metal : c, 0.009);
    ring(0, 0, 0.15, 0.43, c, 0.12);
    const needle = ball(0.32, 0, 0.2, 0.065);
    ticks.push((t) =>
      needle.position.set(0.34 * Math.cos(t * 2), 0.34 * Math.sin(t * 2), 0.2),
    );
    for (let k = 0; k < 47; k++) {
      const o = box(
        (k - 23) * 0.119,
        -1.5,
        0.55,
        0.075,
        1,
        0.08,
        k % 4 ? c : white,
        0,
        true,
      );
      ticks.push(
        (t) =>
          (o.scale.y =
            0.15 +
            Math.abs(Math.sin(t * 3 + k * 0.35) * Math.cos(k * 0.63 + t)) *
              1.38),
      );
    }
  }
  return { root, ticks };
}
