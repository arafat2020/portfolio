// Add removable, separately named armor meshes to Blender's compressed chassis.
// Keep the original Draco payload intact and batch the new plates by finish.
import fs from "node:fs";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fileURLToPath } from "node:url";

const units = ["atlas", "spectre", "nexus", "fortress", "ronin", "echo"];
for (const [n, name] of units.entries()) {
  const path = fileURLToPath(
    new URL("../public/models/" + name + ".glb", import.meta.url),
  );
  const b = fs.readFileSync(path),
    end = 20 + b.readUInt32LE(12);
  const g = JSON.parse(b.toString("utf8", 20, end));
  const old = g.meshes.at(-1);
  if (old.name === "Heavy armor") {
    const { views, attributes, bytes } = old.extras;
    g.bufferViews.length = views;
    g.accessors.length = attributes;
    g.buffers[0].byteLength = bytes;
    g.meshes.pop();
    g.nodes.pop();
    g.scenes[0].nodes.pop();
  }
  const extras = {
    views: g.bufferViews.length,
    attributes: g.accessors.length,
    bytes: g.buffers[0].byteLength,
  };
  const batches = new Map();
  function add(mesh, slot) {
    const geo = mesh.index ? mesh.toNonIndexed() : mesh;
    geo.computeVertexNormals();
    const pos = geo.attributes.position,
      normal = geo.attributes.normal;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const shade = 0.78 + 0.17 * normal.getY(i) + 0.04 * normal.getZ(i);
      colors.push(shade, shade, shade);
      geo.attributes.uv.setXY(
        i,
        0.045 + Math.abs(pos.getX(i)) * 0.125 + pos.getZ(i) * 0.03,
        0.5 + pos.getY(i) * 0.155 + pos.getZ(i) * 0.05,
      );
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    if (!batches.has(slot)) batches.set(slot, []);
    batches.get(slot).push(geo);
  }
  const span = [1.34, 1.18, 1.29, 1.43, 1.32, 1.25][n];
  const height = [2.19, 2.07, 2.12, 2.25, 2.09, 2.13][n];
  const width = [1.04, 0.86, 0.92, 1.06, 0.89, 0.94][n];
  for (const s of [-1, 1]) {
    // Extrude in the local face plane, then sweep the outer edge backwards.
    function plate(points, z, depth, slot = 0, slope = 0, edge = 0.033) {
      const shape = new T.Shape(
        points.map(([x, y]) => new T.Vector2(s * x, y)),
      );
      const geo = new T.ExtrudeGeometry(shape, {
        depth: depth - 2 * edge,
        bevelThickness: edge,
        bevelSize: edge,
        bevelSegments: 1,
        curveSegments: 1,
      });
      geo.translate(0, 0, z - depth + edge);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++)
        p.setZ(i, p.getZ(i) - slope * Math.abs(p.getX(i)));
      add(geo, slot);
    }
    function bolt(x, y, z, r = 0.024) {
      add(
        new T.CylinderGeometry(r, r, 0.021, 6)
          .rotateX(Math.PI / 2)
          .translate(s * x, y, z),
        1,
      );
    }
    const x = span,
      h = height,
      w = width;
    // Deep shoulder mantlet, overlapping outer skirts and recessed intake.
    if (n === 0 || n === 3) {
      plate(
        [
          [x - 0.47, 1.68],
          [x - 0.3, h - 0.11],
          [x + 0.18, h],
          [x + w * 0.73, h - 0.18],
          [x + w, 1.5],
          [x + w - 0.05, 1.16],
          [x + 0.32, 1.08],
          [x - 0.23, 1.32],
        ],
        1.27,
        1.81,
        2,
        0.22,
        0.065,
      );
      plate(
        [
          [x - 0.48, 1.72],
          [x - 0.27, h - 0.07],
          [x + 0.17, h + 0.04],
          [x + w * 0.7, h - 0.13],
          [x + w * 0.88, 1.67],
          [x + 0.43, 1.57],
          [x - 0.16, 1.53],
        ],
        1.36,
        1.8,
        0,
        0.23,
        0.045,
      );
      for (let j = 0; j < 2; j++) {
        const y = 1.6 - j * 0.37;
        plate(
          [
            [x + 0.31, y - 0.057],
            [x + w * 0.87, y + 0.04],
            [x + w, y - 0.21],
            [x + w - 0.07, y - 0.52],
            [x + 0.62, y - 0.39],
            [x + 0.27, y - 0.26],
          ],
          1.45 - j * 0.067,
          1.48,
          0,
          0.26,
        );
      }
      plate(
        [
          [x + 0.29, 1.48],
          [x + w * 0.88, 1.56],
          [x + w * 0.94, 1.45],
          [x + 0.31, 1.37],
        ],
        1.466,
        0.051,
        5,
        0.26,
        0.009,
      );
      plate(
        [
          [x - 0.21, 1.78],
          [x - 0.1, h - 0.16],
          [x + 0.26, h - 0.21],
          [x + 0.32, 1.73],
        ],
        1.38,
        0.11,
        2,
        0.23,
        0.012,
      );
      for (let j = 0; j < 5; j++) {
        const u = x - 0.125 + j * 0.086;
        plate(
          [
            [u, 1.78],
            [u + 0.033, h - 0.195],
            [u + 0.055, h - 0.2],
            [u + 0.024, 1.78],
          ],
          1.395,
          0.04,
          1,
          0.23,
          0.005,
        );
      }
      for (const u of [x + 0.37, x + w * 0.8]) bolt(u, 1.64, 1.37 - 0.23 * u);
    } else if (n === 2) {
      // Leave the three circular nodes exposed along the leading edge.
      plate(
        [
          [1.48, 1.99],
          [1.81, 2.14],
          [2.23, 1.83],
          [2.28, 0.95],
          [1.87, 0.82],
        ],
        0.91,
        1.54,
        0,
        0.08,
      );
      for (let j = 0; j < 4; j++) {
        const y = 1.74 - j * 0.2;
        plate(
          [
            [1.87, y],
            [2.2, y + 0.08],
            [2.22, y - 0.04],
            [1.91, y - 0.12],
          ],
          0.8,
          0.15,
          1,
          0,
          0.012,
        );
      }
    } else {
      // Swept pauldrons follow the fins, sword housings or radial antennae.
      const tip = [0, 2.45, 0, 0, 2.32, 2.09][n],
        rise = n === 1 ? 2.32 : 1.98;
      plate(
        [
          [1.21, 1.75],
          [1.62, rise],
          [tip - 0.22, 1.63],
          [tip, 0.68],
          [1.74, 1.07],
        ],
        1.21,
        1.43,
        0,
        0.19,
      );
      plate(
        [
          [1.46, 1.73],
          [1.65, rise - 0.11],
          [tip - 0.27, 1.59],
          [tip - 0.12, 0.99],
          [1.79, 1.32],
        ],
        1.25,
        0.12,
        1,
        0.19,
        0.018,
      );
      for (let j = 0; j < 3; j++) {
        const u = 1.68 + j * 0.11;
        plate(
          [
            [u, 1.76],
            [u + 0.055, 1.71],
            [u + 0.16, 1.43],
            [u + 0.1, 1.47],
          ],
          1.28,
          0.08,
          2,
          0.19,
          0.007,
        );
      }
    }
    // High neck guards and interlocking breastplate around the existing reactor.
    plate(
      [
        [0.33, 1.48],
        [0.35, 1.84],
        [0.74, 2.04],
        [1.14, 1.91],
        [1.22, 1.44],
      ],
      0.79,
      1.47,
      1,
      0.16,
    );
    if (n !== 2 && n !== 1) {
      plate(
        [
          [0.37, 1.45],
          [0.55, 1.69],
          [1.12, 1.85],
          [1.54, 1.54],
          [1.39, 1.16],
          [0.91, 0.94],
          [0.64, 1.14],
        ],
        1.42,
        0.74,
        0,
        0.29,
        0.048,
      );
      plate(
        [
          [0.52, 1.51],
          [1.12, 1.74],
          [1.39, 1.54],
          [1.26, 1.49],
          [0.61, 1.35],
        ],
        1.46,
        0.085,
        1,
        0.29,
        0.017,
      );
    }
    for (let j = 0; j < 3; j++) {
      const y = 1.01 - j * 0.21;
      plate(
        [
          [0.57, y - 0.14],
          [1.21, y + 0.055],
          [1.12, y - 0.19],
          [0.57, y - 0.34],
        ],
        1.19 - j * 0.08,
        0.62,
        j === 1 ? 1 : 0,
        0.26,
        0.022,
      );
    }
    if (n !== 2 && n !== 1)
      for (let j = 0; j < 4; j++)
        bolt(
          0.73 + j * 0.16,
          1.18 + j * 0.051,
          1.43 - 0.29 * (0.73 + j * 0.16),
          0.017,
        );
    // Armored gauntlet with replaceable knuckle-side guard.
    const a = x + 0.34;
    plate(
      [
        [a - 0.41, 0.27],
        [a + 0.31, 0.39],
        [a + 0.55, 0.13],
        [a + 0.43, -0.49],
        [a + 0.17, -0.65],
        [a - 0.3, -0.51],
        [a - 0.48, -0.04],
      ],
      0.96,
      0.99,
      0,
      0,
      0.046,
    );
    plate(
      [
        [a - 0.26, 0.21],
        [a + 0.23, 0.29],
        [a + 0.36, 0.06],
        [a + 0.22, -0.39],
        [a - 0.16, -0.46],
        [a - 0.31, -0.07],
      ],
      1.035,
      0.14,
      1,
      0,
      0.025,
    );
    for (let j = 0; j < 4; j++) {
      const y = 0.13 - j * 0.103;
      plate(
        [
          [a - 0.18, y],
          [a + 0.19, y + 0.05],
          [a + 0.17, y - 0.002],
          [a - 0.17, y - 0.053],
        ],
        1.053,
        0.041,
        2,
        0,
        0.008,
      );
    }
    for (const u of [a - 0.23, a + 0.25]) bolt(u, -0.44, 0.976);
    // Hip flares, thigh shells, floating kneecaps and full-depth greaves.
    const step = s * 0.174;
    plate(
      [
        [0.41, -0.06],
        [0.94, 0.035],
        [1.13, -0.52],
        [0.92, -1.04],
        [0.41, -0.89],
        [0.26, -0.42],
      ],
      0.64 + step,
      0.93,
      0,
      0.09,
    );
    plate(
      [
        [0.45, -0.14],
        [0.85, -0.05],
        [0.99, -0.49],
        [0.86, -0.74],
        [0.47, -0.62],
      ],
      0.69 + step,
      0.13,
      1,
      0.09,
      0.024,
    );
    plate(
      [
        [0.37, -1.39],
        [1.11, -1.23],
        [1.29, -1.71],
        [1.22, -2.3],
        [0.53, -2.31],
        [0.33, -1.88],
      ],
      0.67 + step,
      1.02,
      0,
      0.08,
      0.044,
    );
    plate(
      [
        [0.39, -1.09],
        [0.74, -0.93],
        [1.06, -1.1],
        [1.03, -1.41],
        [0.73, -1.62],
        [0.37, -1.4],
      ],
      0.86 + step,
      0.58,
      0,
      0,
      0.04,
    );
    plate(
      [
        [0.51, -1.18],
        [0.74, -1.075],
        [0.94, -1.18],
        [0.91, -1.34],
        [0.72, -1.45],
        [0.49, -1.32],
      ],
      0.904 + step,
      0.11,
      1,
      0,
      0.018,
    );
    for (let j = 0; j < 3; j++) {
      const y = -1.58 - j * 0.21;
      plate(
        [
          [0.56, y - 0.06],
          [1.1, y],
          [1.12, y - 0.13],
          [0.59, y - 0.19],
        ],
        0.7 + step,
        0.14,
        j === 2 ? 5 : 0,
        0.06,
        0.015,
      );
    }
  }
  const chunks = [b.subarray(end + 8, end + 8 + extras.bytes)];
  let size = extras.bytes;
  const primitives = [];
  for (const [material, parts] of batches) {
    const geo = mergeGeometries(parts),
      attributes = {};
    geo.computeBoundingBox();
    for (const [key, semantic] of Object.entries({
      position: "POSITION",
      normal: "NORMAL",
      uv: "TEXCOORD_0",
      color: "COLOR_0",
    })) {
      const attr = geo.attributes[key],
        data = Buffer.from(attr.array.buffer);
      const view =
        g.bufferViews.push({
          buffer: 0,
          byteOffset: size,
          byteLength: data.length,
          target: 34962,
        }) - 1;
      const bounds =
        key === "position"
          ? {
              min: geo.boundingBox.min.toArray(),
              max: geo.boundingBox.max.toArray(),
            }
          : {};
      attributes[semantic] =
        g.accessors.push({
          bufferView: view,
          componentType: 5126,
          count: attr.count,
          type: "VEC" + attr.itemSize,
          ...bounds,
        }) - 1;
      chunks.push(data);
      size += data.length;
    }
    primitives.push({ attributes, material });
  }
  const mesh = g.meshes.push({ name: "Heavy armor", extras, primitives }) - 1;
  g.scenes[0].nodes.push(g.nodes.push({ mesh, name: "Heavy armor" }) - 1);
  g.buffers[0].byteLength = size;
  const json = Buffer.from(JSON.stringify(g)),
    pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
  const words = (...numbers) => {
    const buf = Buffer.alloc(numbers.length * 4);
    numbers.forEach((v, i) => buf.writeUInt32LE(v, 4 * i));
    return buf;
  };
  const len = json.length + pad.length;
  fs.writeFileSync(
    path,
    Buffer.concat([
      words(0x46546c67, 2, 28 + len + size, len, 0x4e4f534a),
      json,
      pad,
      words(size, 0x004e4942),
      ...chunks,
    ]),
  );
  console.log(name, size - extras.bytes);
}
