import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const lights = [
  "#ff8834",
  "#7beaff",
  "#48ffca",
  "#ffc346",
  "#ff4440",
  "#c798ff",
  "#ff9c53",
];
export function titan(n: number) {
  const root = new T.Group(),
    ticks: ((t: number) => void)[] = [];
  const c = lights[n],
    black = "#101922",
    steel = "#697784",
    white = "#d7deda",
    paint = [
      "#3e5160",
      "#b7cbd0",
      "#2a5c63",
      "#72716a",
      "#262733",
      "#555475",
      "#627785",
    ][n],
    trim = [
      "#c3501b",
      "#215366",
      "#d8e7db",
      "#c68020",
      "#b51f23",
      "#aa91c9",
      "#dd6e31",
    ][n];
  const batches = new Map<string, T.BufferGeometry[]>();
  function part(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: string,
    rz = 0,
    rx = 0,
  ) {
    const b = g.index ? g.toNonIndexed() : g;
    if (b !== g) g.dispose();
    b.rotateX(rx).rotateZ(rz).translate(x, y, z);
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color)!.push(b);
  }
  function plate(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = paint,
    r = 0,
    angle = 0,
  ) {
    part(
      new RoundedBoxGeometry(
        w,
        h,
        d,
        1,
        Math.min(0.095, w * 0.16, h * 0.16, d * 0.16),
      ),
      x,
      y,
      z,
      col,
      r,
      angle,
    );
  }
  function axle(
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    col = black,
    rx = Math.PI / 2,
  ) {
    part(new T.CylinderGeometry(r, r, d, 24), x, y, z, col, 0, rx);
  }
  function rim(
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    color = c,
    flat = false,
  ) {
    part(
      new T.TorusGeometry(r, width, 6, 64),
      x,
      y,
      z,
      color,
      0,
      flat ? Math.PI / 2 : 0,
    );
  }
  function flush() {
    for (const [color, parts] of Array.from(batches)) {
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      root.add(
        new T.Mesh(
          g,
          color === c || color === "#fffad7"
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshStandardMaterial({
                color,
                metalness: 0.48,
                roughness: 0.44,
                flatShading: true,
              }),
        ),
      );
    }
    batches.clear();
  }
  if (n === 6) {
    for (let k = 0; k < 4; k++)
      axle(
        0,
        -2 + k * 0.31,
        0,
        1.53 - k * 0.23,
        0.29,
        k === 1 ? trim : paint,
        0,
      );
    plate(0, -0.57, 0, 0.68, 1.22, 0.68);
    for (const s of [-1, 1]) {
      plate(s * 0.55, -0.1, 0, 0.18, 1.34, 0.23, steel, -s * 0.29);
    }
    flush();
    const dish = new T.Group();
    root.add(dish);
    dish.position.y = 0.44;
    dish.rotation.x = -0.58;
    const points = Array.from(
      { length: 21 },
      (_, j) => new T.Vector2(j * 0.096, (j * 0.096) ** 2 * 0.18),
    );
    const shell = new T.Mesh(
      new T.LatheGeometry(points, 72),
      new T.MeshStandardMaterial({ color: white, side: T.DoubleSide }),
    );
    shell.rotation.x = Math.PI / 2;
    dish.add(shell);
    for (let k = 0; k < 12; k++) {
      const rib = new T.Mesh(
        new T.BoxGeometry(0.04, 2, 0.042),
        new T.MeshStandardMaterial({ color: steel }),
      );
      const a = (k * Math.PI) / 6;
      rib.position.set(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.38);
      rib.rotation.order = "ZXY";
      rib.rotation.z = -a;
      rib.rotation.x = 0.32;
      dish.add(rib);
    }
    const mast = new T.Mesh(
      new T.CylinderGeometry(0.055, 0.08, 1.5),
      new T.MeshStandardMaterial({ color: black }),
    );
    mast.rotation.x = Math.PI / 2;
    mast.position.z = 0.75;
    dish.add(mast);
    const light = new T.Mesh(
      new T.SphereGeometry(0.125),
      new T.MeshBasicMaterial({ color: c }),
    );
    light.position.z = 1.52;
    dish.add(light);
    ticks.push((t) => {
      dish.rotation.order = "YXZ";
      dish.rotation.y = 0.55 + Math.sin(t * 0.42) * 1.2;
      light.scale.setScalar(0.9 + 0.26 * Math.sin(t * 4));
    });
    return { root, ticks };
  }
  const heavy = n === 0 || n === 3,
    slim = n === 1 || n === 5;
  // Launch dais with radial alignment marks.
  axle(0, -2.38, 0, 2.05, 0.16, black, 0);
  rim(0, -2.29, 0, 1.94, 0.016, c, true);
  for (let j = 0; j < 48; j++) {
    const a = (j * Math.PI) / 24;
    plate(
      Math.sin(a) * 1.78,
      -2.29,
      Math.cos(a) * 1.78,
      0.055,
      0.018,
      0.07,
      j % 4 ? steel : c,
    );
  }
  plate(0, 0.22, 0, 0.83, 1.24, 0.65, black);
  plate(0, -0.22, 0, 1.07, 0.39, 0.76);
  for (let k = 0; k < 4; k++)
    plate(
      0,
      0.06 + k * 0.15,
      0.34,
      0.71 + k * 0.09,
      0.105,
      0.21,
      k === 1 ? steel : paint,
    );
  plate(0, 1, 0, 1.65, 0.9, 0.97, black);
  plate(0, 1.62, 0, 0.48, 0.45, 0.44, steel);
  plate(0, 1.91, 0.06, 0.68, 0.62, 0.61);
  plate(0, 1.88, 0.37, 0.58, 0.26, 0.11, black);
  plate(0, 1.91, 0.434, 0.47, 0.067, 0.045, c);
  plate(0, 1.72, 0.38, 0.29, 0.17, 0.14, steel);
  plate(0, 2.14, 0.19, 0.45, 0.16, 0.53, paint, 0, -0.13);
  for (const s of [-1, 1]) {
    const x = (v: number) => s * v;
    const shoulder = heavy ? 1.34 : 1.14;
    plate(x(0.36), 1.92, 0.04, 0.12, 0.32, 0.34, trim);
    plate(
      x(0.39),
      2.1,
      0.01,
      0.044,
      n === 4 ? 0.85 : 0.43,
      0.05,
      steel,
      -s * 0.29,
    );
    plate(x(0.54), 1.15, 0.43, 0.93, 0.48, 0.42, paint, s * 0.23);
    plate(x(0.65), 1.26, 0.642, 0.48, 0.064, 0.03, trim, s * 0.23);
    for (let j = 0; j < 4; j++)
      plate(
        x(0.48 + j * 0.094),
        1.02,
        0.655,
        0.048,
        0.14,
        0.03,
        black,
        s * 0.23,
      );
    plate(x(0.59), 0.75, 0.33, 0.47, 0.27, 0.34, steel, s * 0.39);
    axle(x(shoulder), 1.2, 0, 0.42, 0.86);
    plate(
      x(shoulder),
      1.43,
      0,
      heavy ? 0.99 : 0.68,
      heavy ? 0.71 : 0.53,
      1.02,
      paint,
      -s * 0.21,
    );
    plate(
      x(shoulder + 0.08),
      1.44,
      0.52,
      0.17,
      heavy ? 0.64 : 0.46,
      0.05,
      trim,
      -s * 0.21,
    );
    for (let j = 0; j < 3; j++)
      plate(
        x(shoulder - 0.22),
        1.32 + j * 0.085,
        0.53,
        0.18,
        0.034,
        0.035,
        j === 0 ? c : white,
      );
    plate(x(shoulder + 0.09), 0.72, 0, 0.4, 0.88, 0.45, black, s * 0.15);
    plate(x(shoulder + 0.12), 0.78, 0.23, 0.33, 0.44, 0.22, steel, s * 0.15);
    axle(x(shoulder + 0.21), 0.36, 0.05, 0.245, 0.56);
    plate(
      x(shoulder + 0.25),
      -0.12,
      0.23,
      heavy ? 0.69 : 0.49,
      0.91,
      0.73,
      paint,
      s * 0.1,
      -0.31,
    );
    plate(
      x(shoulder + 0.25),
      -0.13,
      0.59,
      0.29,
      0.6,
      0.09,
      black,
      s * 0.1,
      -0.31,
    );
    for (let k = 0; k < 5; k++)
      plate(
        x(shoulder + 0.25),
        0.08 - k * 0.107,
        0.58 + k * 0.034,
        0.23,
        0.04,
        0.05,
        k === 1 ? c : steel,
      );
    for (let k = 0; k < 4; k++)
      plate(
        x(shoulder + 0.09 + k * 0.11),
        -0.74,
        0.48,
        0.095,
        0.33,
        0.32,
        black,
        0,
        -0.26,
      );
    plate(x(0.49), -0.77, 0, slim ? 0.45 : 0.62, 1.04, 0.62, black, s * 0.19);
    plate(
      x(0.51),
      -0.72,
      0.18,
      slim ? 0.43 : 0.58,
      0.66,
      0.57,
      paint,
      s * 0.19,
    );
    plate(x(0.55), -0.68, 0.47, 0.075, 0.48, 0.036, trim, s * 0.19);
    axle(x(0.61), -1.18, 0, 0.3, 0.7, steel);
    plate(x(0.61), -1.19, 0.35, 0.44, 0.39, 0.27, paint, 0, -0.18);
    plate(x(0.68), -1.71, 0, slim ? 0.45 : 0.65, 0.82, 0.7, paint, s * 0.13);
    plate(x(0.69), -1.7, 0.38, 0.34, 0.58, 0.15, black, s * 0.13);
    for (let j = 0; j < 4; j++)
      plate(
        x(0.67 + j * 0.014),
        -1.52 - j * 0.12,
        0.46,
        0.29,
        0.055,
        0.04,
        j === 0 ? trim : steel,
      );
    plate(x(0.73), -2.12, 0.17, slim ? 0.61 : 0.79, 0.32, 1.14, black);
    plate(x(0.73), -2.06, 0.43, 0.57, 0.24, 0.63, paint);
    plate(x(0.73), -2.12, 0.752, 0.4, 0.035, 0.026, c);
    if (n === 0)
      for (let k = 0; k < 2; k++) {
        axle(x(0.72 + k * 0.26), 1.49, -0.49, 0.118, 1.22, steel, 0);
        axle(x(0.72 + k * 0.26), 2.05, -0.49, 0.13, 0.065, trim, 0);
      }
    if (n === 1 || n === 5)
      for (let k = 0; k < (n === 1 ? 2 : 5); k++) {
        const angle = 0.55 + k * 0.37;
        plate(
          x(0.64 + Math.sin(angle)),
          0.97 + Math.cos(angle),
          -0.68,
          0.23,
          2.5,
          0.18,
          k % 2 ? steel : paint,
          -s * angle,
        );
        plate(
          x(0.64 + 1.85 * Math.sin(angle)),
          0.97 + 1.85 * Math.cos(angle),
          -0.57,
          0.075,
          0.69,
          0.045,
          c,
          -s * angle,
        );
      }
    if (n === 2)
      for (let k = 0; k < 3; k++) {
        const px = x(1.08 + k * 0.51),
          py = 2.04 - k * 0.31;
        axle(px, py, -0.31, 0.255, 0.34);
        rim(px, py, -0.13, 0.19, 0.042);
        plate(px, py - 0.41, -0.38, 0.135, 0.72, 0.15, steel);
      }
    if (n === 3) {
      plate(x(1.72), 0.02, 0.36, 0.73, 2.26, 0.93, paint);
      for (let j = 0; j < 7; j++)
        plate(
          x(1.72),
          0.88 - j * 0.29,
          0.85,
          0.6,
          0.19,
          0.12,
          j % 2 ? black : trim,
        );
    }
    if (n === 4) {
      plate(x(0.75), 2.13, 0.1, 0.115, 1.18, 0.12, trim, -s * 0.96);
      plate(x(1.26), 0.81, -0.75, 0.15, 3.55, 0.18, steel, -s * 0.52);
      plate(x(1.26), 0.81, -0.65, 0.054, 3.5, 0.04, c, -s * 0.52);
    }
  }
  axle(0, 0.98, 0.61, 0.43, 0.23, black);
  for (let j = 0; j < 3; j++)
    rim(
      0,
      0.98,
      0.74,
      0.36 - j * 0.095,
      j === 1 ? 0.033 : 0.018,
      j === 1 ? white : c,
    );
  axle(0, 0.98, 0.75, 0.117, 0.032, "#fffad7");
  flush();
  const reactor = new T.PointLight(c, 1.2, 2.6);
  reactor.position.set(0, 0.98, 1.07);
  root.add(reactor);
  ticks.push((t) => {
    reactor.intensity = 1.45 + 0.55 * Math.sin(t * 2);
  });
  return { root, ticks };
}
