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
export function relay() {
  const root = new T.Group(),
    ticks: ((t: number) => void)[] = [];
  const c = lights[6],
    black = "#101922",
    steel = "#697784",
    white = "#d7deda",
    paint = "#627785",
    trim = "#dd6e31";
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
                metalness: 0.55,
                roughness: 0.44,
              }),
        ),
      );
    }
    batches.clear();
  }

  for (let k = 0; k < 4; k++)
    axle(0, -2 + k * 0.31, 0, 1.53 - k * 0.23, 0.29, k === 1 ? trim : paint, 0);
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
