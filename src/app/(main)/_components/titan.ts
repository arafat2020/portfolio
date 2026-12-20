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
export function titan(n: number, atlas?: T.Texture) {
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
  const grille = "#404b53",
    alloy = "#a2adba";
  // Keep atlas UVs inside their tile including mipmap gutters.
  function unwrap(g: T.BufferGeometry, color: string, planar = false) {
    if (!atlas || color === c || color === "#fffad7") return;
    const { position: p, uv } = g.attributes;
    g.computeBoundingBox();
    const box = g.boundingBox!,
      size = box.getSize(new T.Vector3());
    const tile =
      color === black ? 1 : color === grille ? 3 : color === paint ? 2 : 0;
    const span = planar
      ? Math.min(0.96, 0.25 + Math.max(size.x, size.y) * 0.66)
      : Math.max(0.16, Math.min(0.92, Math.max(size.x, size.y, size.z)));
    const du = 0.45 * (1 - span) * Math.sin(size.x * 277 + size.y * 311);
    const dv = 0.45 * (1 - span) * Math.cos(size.x * 131 + size.y * 97);
    for (let i = 0; i < p.count; i++) {
      let u = planar ? (p.getX(i) - box.min.x) / size.x : uv.getX(i);
      let v = planar ? (p.getY(i) - box.min.y) / size.y : uv.getY(i);
      if (planar) {
        const normal = g.attributes.normal;
        const face = i - (i % 3);
        const nx = Math.abs(normal.getX(face)),
          ny = Math.abs(normal.getY(face)),
          nz = Math.abs(normal.getZ(face));
        const depth = (p.getZ(i) - box.min.z) / size.z;
        if (nx > nz && nx > ny) u = depth;
        else if (ny > nz) v = depth;
      }
      uv.setXY(
        i,
        (tile % 2) * 0.5 + 0.25 + ((u - 0.5) * span + du) * 0.49,
        (tile < 2 ? 0.5 : 0) + 0.25 + ((v - 0.5) * span + dv) * 0.49,
      );
    }
  }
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
    unwrap(b, color, g.type === "ExtrudeGeometry");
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
    const tint = new T.Color(color);
    if (!atlas)
      return new T.MeshStandardMaterial({
        color,
        metalness: 0.55,
        roughness: 0.44,
      });
    const polished = color === alloy;
    const material = new T.MeshStandardMaterial({
      color: tint.multiplyScalar(
        color === black ? 6 : color === paint ? 3.1 : 1.7,
      ),
      metalness: polished ? 0.88 : 0.54,
      roughness: polished ? 0.29 : 0.57,
      map: atlas,
      bumpMap: atlas,
      bumpScale: polished ? 0.002 : 0.009,
    });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         float wear=texture2D(map,vMapUv).r;
         roughnessFactor=clamp(roughnessFactor+.21-.52*wear,.18,.87);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.43,.47),smoothstep(.54,.94,wear)*.65);`,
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
  // Cut armor from individually beveled outlines. Both halves have their own pitch.
  function panel(
    points: number[][],
    z: number,
    depth: number,
    color: string,
    angle = 0,
    tilt = 0,
  ) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSegments: 1,
      bevelThickness: 0.012,
      bevelSize: 0.011,
    });
    part(g, 0, 0, z, color, angle, tilt);
  }
  function strut(a: number[], b: number[], radius: number, color: string) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const delta = end.clone().sub(start),
      mid = start.lerp(end, 0.5);
    const g = new T.CylinderGeometry(radius, radius, delta.length(), 10);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    part(g, mid.x, mid.y, mid.z, color);
  }
  function bolts(a: number[], b: number[], count: number, r = 0.012) {
    for (let j = 0; j < count; j++) {
      const p = new T.Vector3(...a).lerp(new T.Vector3(...b), j / (count - 1));
      part(
        new T.CylinderGeometry(r, r, 0.014, 6),
        p.x,
        p.y,
        p.z,
        alloy,
        0,
        Math.PI / 2,
      );
    }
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
  shell(0, 1.06, 0.01, 2.06, 1.04, 1.22, 0.58, paint);
  shell(0, 0.19, 0, 1.15, 0.93, 0.75, 0.69, black);
  shell(0, -0.2, 0, 1.29, 0.39, 0.91, 0.84, paint);
  plate(0, 1.57, 0.05, 0.35, 0.34, 0.39, black);
  shell(0, 1.78, 0.2, 0.47, 0.41, 0.55, 0.79, paint, 0, 0.2);
  shell(0, 1.79, 0.37, 0.45, 0.14, 0.4, 0.8, black, 0, 0.18);
  panel(
    [
      [-0.19, 1.72],
      [0, 1.65],
      [0.19, 1.72],
      [0.165, 1.817],
      [0, 1.78],
      [-0.165, 1.817],
    ],
    0.515,
    0.068,
    black,
  );
  panel(
    [
      [-0.24, 1.86],
      [-0.135, 2.015],
      [0.112, 2.015],
      [0.24, 1.86],
      [0, 1.79],
    ],
    0.487,
    0.108,
    paint,
  );
  for (let j = 0; j < 6; j++)
    plate(0, 1.69 + j * 0.012, 0.598, 0.074 + j * 0.008, 0.005, 0.017, steel);

  shell(0, 1.93, 0.29, 0.33, 0.137, 0.42, 1.4, paint, 0, 0.24);
  for (const s of [-1, 1]) {
    const x = (v: number) => s * v;
    const shoulder = heavy ? 1.34 : 1.14;
    const facet = function (
      points: number[][],
      z: number,
      depth: number,
      col = paint,
      tilt = 0,
    ) {
      panel(
        points.map(([u, v]) => [x(u), v]),
        z,
        depth,
        col,
        0,
        tilt,
      );
    };
    // Protective brow, inset temple mechanisms and head-mounted sensors.
    facet(
      [
        [0.012, 1.85],
        [0.116, 1.984],
        [0.216, 1.943],
        [0.287, 1.815],
        [0.166, 1.852],
        [0.03, 1.819],
      ],
      0.52,
      0.098,
      paint,
    );
    for (let j = 0; j < 4; j++)
      plate(
        x(0.175 + j * 0.016),
        1.891 - j * 0.007,
        0.623,
        0.009,
        0.038,
        0.014,
        black,
        s * 0.41,
      );
    axle(x(0.211), 1.731, 0.596, 0.027, 0.039, black);
    axle(x(0.211), 1.731, 0.615, 0.012, 0.026, alloy);
    plate(x(0.147), 1.7, 0.604, 0.073, 0.016, 0.012, alloy, s * 0.78);
    // Recessed optics, face guards and collar.
    plate(x(0.104), 1.795, 0.605, 0.17, 0.009, 0.024, c, s * 0.28);
    facet(
      [
        [0.09, 1.75],
        [0.21, 1.82],
        [0.236, 1.69],
        [0.086, 1.63],
      ],
      0.477,
      0.11,
      steel,
    );
    facet(
      [
        [0.21, 1.46],
        [0.38, 1.71],
        [0.79, 1.75],
        [0.96, 1.64],
        [0.72, 1.48],
      ],
      0.21,
      0.24,
      paint,
    );
    // Multiple load-bearing layers with recessed vents between breastplates.
    facet(
      [
        [0.015, 1.46],
        [0.39, 1.61],
        [0.97, 1.55],
        [1.085, 1.37],
        [0.86, 0.81],
        [0.41, 0.65],
        [0.12, 1.14],
      ],
      0.48,
      0.237,
      black,
    );
    facet(
      [
        [0.027, 1.49],
        [0.49, 1.635],
        [0.99, 1.56],
        [1.09, 1.35],
        [0.48, 1.24],
        [0.21, 1.15],
        [0.02, 1.265],
      ],
      0.52,
      0.215,
      paint,
      0.046,
    );
    facet(
      [
        [0.43, 1.197],
        [1.025, 1.298],
        [0.93, 1.04],
        [0.425, 0.895],
      ],
      0.67,
      0.097,
      grille,
    );
    facet(
      [
        [0.423, 0.87],
        [0.95, 1.018],
        [0.802, 0.732],
        [0.34, 0.566],
      ],
      0.607,
      0.147,
      paint,
    );
    for (let k = 0; k < 8; k++)
      plate(
        x(0.49 + k * 0.062),
        1.07 + k * 0.016,
        0.779,
        0.014,
        0.215,
        0.029,
        steel,
        -s * 0.19,
      );
    bolts([x(0.29), 1.406, 0.816], [x(0.93), 1.53, 0.82], 8);
    bolts([x(0.43), 0.659, 0.77], [x(0.76), 0.77, 0.77], 5);
    // Collar service doors and lift lugs.
    facet(
      [
        [0.326, 1.504],
        [0.48, 1.613],
        [0.856, 1.564],
        [0.953, 1.493],
        [0.765, 1.433],
        [0.438, 1.429],
      ],
      0.733,
      0.09,
      paint,
    );
    for (let j = 0; j < 5; j++) {
      plate(
        x(0.531 + 0.044 * j),
        1.518 - 0.006 * j,
        0.832,
        0.026,
        0.065,
        0.019,
        black,
        -s * 0.27,
      );
      plate(
        x(0.574 + 0.063 * j),
        0.821 + 0.021 * j,
        0.769,
        0.038,
        0.057,
        0.022,
        grille,
        s * 0.24,
      );
    }
    for (const dx of [0.415, 0.861]) {
      axle(x(dx), 1.52, 0.836, 0.019, 0.02, black);
      axle(x(dx), 1.52, 0.846, 0.008, 0.018, alloy);
    }
    // Shingled pauldrons and segmented side fairings.
    const w = shoulder;
    facet(
      [
        [w - 0.34, 1.69],
        [w - 0.2, 1.916],
        [w + 0.25, 1.83],
        [w + 0.55, 1.52],
        [w + 0.67, 1.15],
        [w + 0.15, 1.24],
        [w - 0.25, 1.47],
      ],
      0.338,
      0.29,
      paint,
    );
    facet(
      [
        [w - 0.28, 1.75],
        [w - 0.16, 1.912],
        [w + 0.19, 1.87],
        [w + 0.47, 1.62],
        [w + 0.11, 1.679],
      ],
      0.563,
      0.109,
      steel,
    );
    if (n === 0 || n === 4)
      facet(
        [
          [w - 0.233, 1.536],
          [w + 0.31, 1.436],
          [w + 0.445, 1.304],
          [w - 0.19, 1.425],
        ],
        0.633,
        0.019,
        trim,
      );
    bolts([x(w - 0.17), 1.82, 0.686], [x(w + 0.17), 1.76, 0.686], 5);
    for (let j = 0; j < 3; j++) {
      const h = 1.52 - j * 0.166;
      facet(
        [
          [w + 0.23, h],
          [w + 0.57, h - 0.09],
          [w + 0.675, h - 0.325],
          [w + 0.26, h - 0.21],
        ],
        0.31 - j * 0.038,
        0.265,
        paint,
      );
      strut(
        [x(w + 0.23), h - 0.18, 0.594 - j * 0.038],
        [x(w + 0.601), h - 0.273, 0.594 - j * 0.038],
        0.011,
        alloy,
      );
    }
    for (let j = 0; j < 5; j++) {
      const u = w - 0.135 + j * 0.107,
        h = 1.732 - j * 0.037;
      plate(x(u), h, 0.69, 0.066, 0.052, 0.041, black, -s * 0.32);
      axle(x(u), h, 0.718, 0.011, 0.018, alloy);
    }
    facet(
      [
        [w + 0.11, 1.551],
        [w + 0.395, 1.503],
        [w + 0.535, 1.216],
        [w + 0.209, 1.278],
      ],
      0.568,
      0.092,
      n === 0 ? trim : paint,
    );
    // Braided feed lines between the backpack and shoulder bearings.
    for (let k = 0; k < 3; k++) {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(x(0.34 + k * 0.055), 1.45, -0.69),
        new T.Vector3(x(0.55 + k * 0.038), 1.91 + k * 0.037, -0.49),
        new T.Vector3(x(0.84 + k * 0.04), 1.872 + k * 0.022, -0.192),
        new T.Vector3(x(1.06), 1.54, 0.17),
      ]);
      part(new T.TubeGeometry(path, 32, 0.046, 9, false), 0, 0, 0, black);
      for (let j = 1; j < 24; j++) {
        const pos = path.getPointAt(j / 24);
        const band = new T.CylinderGeometry(0.049, 0.049, 0.012, 9, 1, true);
        band.applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            path.getTangentAt(j / 24),
          ),
        );
        part(band, pos.x, pos.y, pos.z, j % 5 === 0 ? alloy : steel);
      }
    }
    for (let j = 0; j < 3; j++) {
      const u = x(0.23 + j * 0.167);
      axle(u, 1.19, -0.96, 0.074, 0.195, black);
      rim(u, 1.19, -1.06, 0.073, 0.009, steel);
      pipe(
        [
          [u, 1.19, -1.079],
          [u, 0.805, -1.12],
          [u * 0.82, 0.42, -0.784],
          [u * 0.57, 0.016, -0.456],
        ],
        0.033,
        black,
      );
    }
    plate(x(0.736), 1.17, -0.781, 0.176, 0.804, 0.268, black);
    for (let j = 0; j < 8; j++)
      plate(x(0.736), 1.49 - j * 0.091, -0.925, 0.194, 0.019, 0.07, alloy);
    for (let k = 0; k < 5; k++) {
      const px = x(w + 0.12 + k * 0.059);
      strut([px, 0.395, 0.364], [px, 0.226, 0.58], 0.014, black);
      plate(
        x(0.514 + k * 0.069),
        -0.568,
        0.544,
        0.044,
        0.167,
        0.022,
        black,
        s * 0.24,
      );
    }
    // Lateral actuator housings are aligned to the transverse joint axes.
    for (const [px, py, pz, r] of [
      [w + 0.542, 1.388, 0.028, 0.276],
      [w + 0.451, 0.36, 0.07, 0.184],
      [w + 0.651, -0.076, 0.222, 0.19],
      [0.938, -1.17, 0, 0.159],
    ]) {
      const end = x(px);
      for (const [offset, scale, length, col] of [
        [-0.112, 1, 0.32, black],
        [0.062, 0.91, 0.056, steel],
        [0.096, 0.78, 0.036, grille],
        [0.125, 0.43, 0.031, black],
        [0.143, 0.28, 0.018, alloy],
      ] as const) {
        const drum = new T.CylinderGeometry(r * scale, r * scale, length, 28);
        part(drum, end + x(offset), py, pz, col, Math.PI / 2);
      }
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        part(
          new T.CylinderGeometry(0.012, 0.012, 0.023, 6),
          end + x(0.093),
          py + Math.sin(a) * r * 0.844,
          pz + Math.cos(a) * r * 0.844,
          alloy,
          Math.PI / 2,
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      const z = -0.21 + j * 0.15;
      pipe(
        [
          [x(w + 0.28), 1.18, z],
          [x(w + 0.43), 0.93, z - 0.05],
          [x(w + 0.415), 0.635, z],
          [x(w + 0.31), 0.38, z],
        ],
        0.032,
        j === 1 ? alloy : black,
      );
      plate(
        x(w + 0.609),
        1.164 - j * 0.088,
        0.023,
        0.08,
        0.054,
        0.53,
        grille,
        -s * 0.25,
      );
    }
    // Exterior service loops and hydraulic rams connecting the torso to the hips.
    for (let k = 0; k < 4; k++) {
      pipe(
        [
          [x(0.24 + k * 0.071), 0.65, 0.59],
          [x(0.285 + k * 0.09), 0.34, 0.502],
          [x(0.42 + k * 0.055), 0.038, 0.46],
          [x(0.46 + k * 0.036), -0.2, 0.33],
        ],
        k % 2 ? 0.029 : 0.045,
        k === 1 ? steel : black,
      );
      pipe(
        [
          [x(0.33 + k * 0.053), 1.45, -0.35],
          [x(0.37 + k * 0.06), 1.76 + k * 0.035, -0.455],
          [x(0.99), 1.71, -0.566],
          [x(1.32), 1.19, -0.39],
        ],
        0.034,
        k === 2 ? steel : black,
      );
      strut(
        [x(w + 0.08 + k * 0.079), 1.11, 0.36],
        [x(w + 0.16 + k * 0.072), 0.38, 0.317],
        0.03,
        k % 2 ? alloy : black,
      );
      strut(
        [x(w + 0.08 + k * 0.079), 1.11, 0.36],
        [x(w + 0.122 + k * 0.079), 0.76, 0.346],
        0.044,
        black,
      );
      plate(x(0.33), 1.224 - k * 0.124, -0.814, 0.48, 0.08, 0.22, grille);
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.35 - j * 0.16;
      facet(
        [
          [0.016, y + 0.123],
          [0.243, y + 0.09],
          [0.19, y - 0.031],
          [0.018, y - 0.052],
        ],
        0.39,
        0.136,
        paint,
      );
    }
    facet(
      [
        [0.33, -0.38],
        [0.76, -0.26],
        [0.864, -0.83],
        [0.58, -1.002],
        [0.374, -0.78],
      ],
      0.31,
      0.22,
    );
    facet(
      [
        [0.48, -1.33],
        [0.681, -1.068],
        [0.949, -1.28],
        [0.875, -1.85],
        [0.572, -1.81],
      ],
      0.29,
      0.227,
    );
    facet(
      [
        [w - 0.084, 0.26],
        [w + 0.54, 0.27],
        [w + 0.61, -0.28],
        [w + 0.433, -0.611],
        [w - 0.054, -0.475],
      ],
      0.52,
      0.215,
    );
    plate(x(w + 0.24), -0.134, 0.746, 0.297, 0.514, 0.041, grille, s * 0.15);
    bolts([x(w + 0.02), 0.22, 0.754], [x(w + 0.45), 0.22, 0.754], 6);
    facet(
      [
        [0.062, 1.6],
        [0.82, 1.46],
        [0.794, 0.515],
        [0.49, 0.307],
        [0.088, 0.627],
      ],
      -0.837,
      0.244,
      paint,
    );
    for (let j = 0; j < 7; j++)
      plate(
        x(0.45),
        1.446 - j * 0.103,
        -0.853,
        0.55,
        0.048,
        0.098,
        steel,
        s * 0.13,
      );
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
        0.804,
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
  // Match the portraits: recessed turbines, protected cores or sealed glacis.
  if (n === 3 || n === 4) {
    panel(
      [
        [-0.7, 1.36],
        [0, 1.482],
        [0.7, 1.36],
        [0.472, 0.872],
        [0.22, 0.597],
        [-0.22, 0.597],
        [-0.472, 0.872],
      ],
      0.694,
      0.149,
      paint,
    );
    if (n === 4) plate(0.29, 1.088, 0.857, 0.107, 0.647, 0.01, trim, -0.21);
    else plate(0, 0.832, 0.856, 0.29, 0.236, 0.018, grille);
    bolts([-0.445, 1.251, 0.862], [0.445, 1.251, 0.862], 11);
  } else if (n === 2) {
    plate(0, 1.012, 0.731, 0.734, 0.676, 0.129, grille);
    for (let j = -1; j <= 1; j++)
      for (let k = 0; k < 3; k++)
        plate(0.176 * j, 0.806 + 0.047 * k, 0.81, 0.12, 0.024, 0.03, c);
  } else {
    axle(0, 0.98, 0.694, 0.414, 0.188, black);
    rim(0, 0.98, 0.803, 0.389, 0.032, steel);
    axle(0, 0.98, 0.797, 0.205, 0.023, c);
    for (let j = 0; j < 6; j++)
      rim(
        0,
        0.98,
        0.814,
        0.197 - j * 0.027,
        0.006,
        j % 2 === 0 ? black : steel,
      );
    for (let k = 0; k < 44; k++) {
      const a = (k * Math.PI) / 22;
      plate(
        Math.sin(a) * 0.274,
        0.98 + Math.cos(a) * 0.274,
        0.813,
        0.026,
        0.152,
        0.066,
        k % 3 === 0 ? steel : black,
        -a + 0.18,
      );
      if (k % 2 === 0)
        axle(
          Math.sin(a) * 0.375,
          0.98 + Math.cos(a) * 0.375,
          0.834,
          0.009,
          0.014,
          alloy,
        );
      if (k % 4 === 0)
        plate(
          Math.sin(a) * 0.135,
          0.98 + Math.cos(a) * 0.135,
          0.828,
          0.012,
          0.109,
          0.023,
          black,
          -a + 0.28,
        );
    }
    axle(0, 0.98, 0.824, 0.069, 0.025, "#fffad7");
  }
  flush();
  // Additive hot lenses are depth tested so the housing hides them from behind.
  function lens(x: number, y: number, z: number, size: number, alpha: number) {
    const material = new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color(c) }, strength: { value: alpha } },
      vertexShader: `
    varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform vec3 tint; uniform float strength;
    void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(tint,strength*(exp(-4.7*r)+.22*exp(-14.*r))*(1.-smoothstep(.7,1.,r)));}`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const flare = new T.Mesh(new T.PlaneGeometry(size, size), material);
    flare.position.set(x, y, z);
    root.add(flare);
    ticks.push((t) => {
      material.uniforms.strength.value = alpha * (1 + 0.08 * Math.sin(t * 2));
    });
  }
  if (n !== 3 && n !== 4)
    lens(
      0,
      n === 2 ? 0.858 : 0.98,
      0.895,
      n === 2 ? 0.96 : 1.61,
      n === 2 ? 0.65 : 1.26,
    );
  for (const sign of [-1, 1]) lens(sign * 0.094, 1.796, 0.63, 0.29, 0.59);
  const reactor = new T.PointLight(c, 1.2, 2.6);
  reactor.position.set(0, 0.98, 1.07);
  root.add(reactor);
  ticks.push((t) => {
    reactor.intensity =
      (n === 3 || n === 4 ? 0.02 : 0.32) + 0.015 * Math.sin(t * 2);
  });
  return { root, ticks };
}
