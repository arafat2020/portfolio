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
      "#7c8f99",
      "#2a5c63",
      "#72716a",
      "#262733",
      "#555475",
      "#627785",
    ][n],
    trim = [
      "#c3501b",
      "#215366",
      "#42746d",
      "#946025",
      "#7a201f",
      "#645978",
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
  function armor(color: string) {
    const material = new T.MeshStandardMaterial({
      color,
      metalness: 0.72,
      roughness: 0.43,
      flatShading: true,
    });
    // Procedural pitting and streaking in model coordinates, independent of camera motion.
    if (n < 6)
      material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 hull;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nhull=position;",
          );
        shader.fragmentShader =
          "varying vec3 hull;\n" +
          shader.fragmentShader.replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
vec3 cell=floor(hull*155.);
float grain=fract(sin(dot(mod(cell,113.),vec3(1.37,8.92,4.17)))*1167.32);
float stain=sin(hull.x*143.+sin(hull.z*111.)+sin(hull.y*7.));
diffuseColor.rgb*=.66+.42*grain+.11*stain;
diffuseColor.rgb+=step(.978,grain)*.085;
roughnessFactor=clamp(.27+.31*grain+.08*stain,.22,.72);`,
          );
      };
    return material;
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
            : armor(color),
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
  // Tapered polygonal armor with chamfered edges.
  function shell(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    taper: number,
    color: string,
    angle = 0,
    tilt = 0,
  ) {
    const g = new T.CylinderGeometry(1, taper, h, 8, 1, false, Math.PI / 8);
    g.scale(w * 0.54, 1, d * 0.54);
    part(g, x, y, z, color, angle, tilt);
  }
  function pipe(points: number[][], radius: number, color: string) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    part(new T.TubeGeometry(curve, 14, radius, 7, false), 0, 0, 0, color);
  }
  axle(0, -2.38, 0, 1.65, 0.16, black, 0);
  rim(0, -2.29, 0, 1.6, 0.008, steel, true);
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
  shell(0, 1.06, 0.01, 2.06, 1.04, 1.22, 0.58, paint);
  shell(0, 0.19, 0, 1.15, 0.93, 0.75, 0.69, black);
  shell(0, -0.2, 0, 1.29, 0.39, 0.91, 0.84, paint);
  plate(0, 1.57, 0.05, 0.35, 0.34, 0.39, black);
  shell(0, 1.78, 0.2, 0.47, 0.41, 0.55, 0.79, paint, 0, 0.2);
  shell(0, 1.79, 0.37, 0.45, 0.14, 0.4, 0.8, black, 0, 0.18);
  plate(0, 1.792, 0.575, 0.314, 0.022, 0.025, c);
  shell(0, 1.93, 0.29, 0.33, 0.137, 0.42, 1.4, paint, 0, 0.24);
  for (const s of [-1, 1]) {
    const x = (v: number) => s * v;
    const shoulder = heavy ? 1.34 : 1.14;
    plate(x(0.221), 1.78, 0.15, 0.059, 0.22, 0.31, steel);
    plate(
      x(0.242),
      1.96,
      0.06,
      0.018,
      s === 1 ? 0.4 : 0.24,
      0.022,
      steel,
      -s * 0.13,
    );
    shell(x(0.67), 1.39, 0.08, 0.94, 0.45, 1.24, 0.88, paint, -s * 0.19);
    shell(
      x(shoulder + 0.04),
      1.51,
      0,
      heavy ? 0.96 : 0.72,
      0.72,
      1.11,
      1.36,
      paint,
      -s * 0.32,
    );
    shell(
      x(shoulder + 0.09),
      1.77,
      0,
      heavy ? 0.83 : 0.59,
      0.21,
      1.04,
      1.24,
      steel,
      -s * 0.32,
    );
    for (let k = 0; k < 3; k++) {
      shell(
        x(shoulder + 0.2),
        1.22 - k * 0.115,
        0,
        heavy ? 0.83 : 0.63,
        0.15,
        0.96,
        1.1,
        k === 1 ? black : paint,
        -s * 0.27,
      );
      shell(
        x(0.48),
        0.69 - k * 0.155,
        0.23,
        0.48,
        0.21,
        0.68,
        0.8,
        paint,
        s * 0.43,
      );
      plate(x(0.57 + k * 0.13), 1.34, 0.69, 0.07, 0.26, 0.042, black, s * 0.3);
      pipe(
        [
          [x(0.36 + k * 0.052), 0.94, -0.43],
          [x(0.56 + k * 0.052), 0.37, -0.47],
          [x(0.33 + k * 0.064), -0.19, -0.23],
        ],
        0.032,
        k === 1 ? steel : black,
      );
      pipe(
        [
          [x(0.34 + k * 0.042), 0.62, 0.45],
          [x(0.45 + k * 0.036), 0.21, 0.35],
          [x(0.32 + k * 0.038), -0.18, 0.44],
        ],
        0.026,
        k === 1 ? steel : black,
      );
      pipe(
        [
          [x(shoulder), 1.02, -0.26],
          [x(shoulder + 0.32 + k * 0.06), 0.51, -0.31],
          [x(shoulder + 0.32), 0.08, -0.08],
        ],
        0.029,
        k === 1 ? steel : black,
      );
    }
    for (let k = 0; k < 6; k++) {
      axle(
        x(shoulder + 0.21 + k * 0.032),
        1.65 - k * 0.088,
        0.571,
        0.019,
        0.037,
        steel,
      );
      plate(x(0.5), 1.31 - k * 0.09, -0.62, 0.67, 0.054, 0.16, steel, s * 0.18);
    }
    for (const side of [-1, 1]) {
      const px = shoulder + 0.22 + side * 0.167;
      axle(x(px), 0.63, 0.253, 0.046, 0.62, steel, 0);
      axle(x(px), 0.79, 0.26, 0.064, 0.34, black, 0);
      axle(x(0.67 + side * 0.18), -1.44, -0.26, 0.054, 0.91, steel, 0);
    }
    shell(
      x(shoulder + 0.28),
      -0.11,
      0.23,
      heavy ? 0.89 : 0.66,
      0.99,
      0.9,
      0.69,
      paint,
      s * 0.11,
      -0.32,
    );
    shell(x(0.49), -0.61, 0.08, 0.75, 0.72, 0.8, 0.72, paint, s * 0.2);
    shell(x(0.64), -1.24, 0.25, 0.52, 0.52, 0.61, 0.64, steel, s * 0.1, 0.28);
    shell(x(0.71), -1.73, 0, 0.71, 0.78, 0.84, 0.74, paint, s * 0.13);
    for (let j = 0; j < 3; j++)
      plate(
        x(0.73),
        -1.97 - j * 0.054,
        0.51 + j * 0.115,
        0.57,
        0.087,
        0.21,
        paint,
        0,
        0.22,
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
        k === 1 ? trim : steel,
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
    plate(x(0.73), -2.12, 0.752, 0.4, 0.035, 0.026, steel);
    if (n === 0)
      for (let k = 0; k < 2; k++) {
        axle(x(0.72 + k * 0.26), 1.49, -0.49, 0.118, 1.22, steel, 0);
        axle(x(0.72 + k * 0.26), 2.05, -0.49, 0.13, 0.065, trim, 0);
      }
    if (n === 1 || n === 5) {
      const count = n === 1 ? 2 : 5;
      for (let k = 0; k < count; k++) {
        const angle = n === 1 ? 1.04 + k * 0.3 : 0.53 + k * 0.255;
        const length = (n === 1 ? 1.86 : 1.73) - 0.05 * k;
        const fin = new T.CylinderGeometry(0.018, 0.26, length, 5);
        fin.scale(1, 1, 0.52);
        part(
          fin,
          x(0.64 + 0.5 * length * Math.sin(angle)),
          1.19 + 0.5 * length * Math.cos(angle),
          -0.58,
          paint,
          -s * angle,
          -0.15,
        );
        plate(
          x(0.64 + 0.42 * length * Math.sin(angle)),
          1.19 + 0.42 * length * Math.cos(angle),
          -0.45,
          0.045,
          length * 0.7,
          0.042,
          steel,
          -s * angle,
        );
      }
    }
    if (n === 2) {
      pipe(
        [
          [x(0.48), 1.45, -0.23],
          [x(0.74), 2.02, -0.14],
          [x(1.24), 1.71, 0.25],
        ],
        0.087,
        black,
      );
      for (let k = 0; k < 3; k++) {
        const px = x(1.23 + k * 0.137),
          py = 1.76 - k * 0.27;
        axle(px, py, 0.51, 0.152, 0.31, black);
        rim(px, py, 0.67, 0.121, 0.016, steel);
        axle(px, py, 0.686, 0.078, 0.052, paint);
        axle(px, py, 0.714, 0.022, 0.006, c);
      }
    }
    if (n === 3) {
      shell(
        x(1.74),
        -0.03,
        0.46,
        1.08,
        1.88,
        1.13,
        0.74,
        paint,
        s * 0.105,
        -0.08,
      );
      for (let j = 0; j < 8; j++) {
        plate(
          x(1.71),
          0.68 - j * 0.154,
          1.02,
          0.69,
          0.104,
          0.12,
          black,
          0,
          -0.2,
        );
        plate(
          x(1.71),
          0.73 - j * 0.154,
          1.08,
          0.71,
          0.046,
          0.1,
          steel,
          0,
          -0.3,
        );
      }
      for (let k = 0; k < 5; k++)
        plate(
          x(1.45 + k * 0.13),
          0.81,
          1.047,
          0.068,
          0.147,
          0.061,
          trim,
          -0.39,
        );
    }
    if (n === 4) {
      shell(x(0.375), 2.025, 0.19, 0.023, 0.58, 0.06, 5, trim, -s * 0.85);
      plate(x(1.11), 0.74, -0.75, 0.174, 3.57, 0.214, black, -s * 0.53);
      plate(x(1.11), 0.74, -0.63, 0.033, 3.53, 0.035, steel, -s * 0.53);
      for (let k = 0; k < 4; k++)
        shell(
          x(0.75),
          0.06 - k * 0.16,
          0.04,
          0.54,
          0.21,
          0.86,
          1.15,
          k === 1 ? trim : paint,
          s * 0.45,
        );
    }
  }
  axle(0, 0.98, 0.61, 0.43, 0.23, black);
  for (let j = 0; j < 3; j++)
    rim(
      0,
      0.98,
      0.74,
      0.205 - j * 0.057,
      j === 1 ? 0.021 : 0.009,
      j === 1 ? c : steel,
    );
  axle(0, 0.98, 0.75, 0.051, 0.032, "#fffad7");
  for (let k = 0; k < 32; k++) {
    const a = (k * Math.PI) / 16;
    plate(
      Math.sin(a) * 0.302,
      0.98 + Math.cos(a) * 0.302,
      0.746,
      0.036,
      0.137,
      0.057,
      k % 4 === 0 ? trim : black,
      -a,
    );
  }
  flush();
  const reactor = new T.PointLight(c, 1.2, 2.6);
  reactor.position.set(0, 0.98, 1.07);
  root.add(reactor);
  ticks.push((t) => {
    reactor.intensity = 0.48 + 0.22 * Math.sin(t * 2);
  });
  return { root, ticks };
}
