import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { lights } from "./titan";
const paint = [
  "#285079",
  "#ced4d8",
  "#52878b",
  "#95937b",
  "#525c6b",
  "#9078a5",
];
const trim = ["#c87c31", "#8dabb9", "#448180", "#da9629", "#b83120", "#675085"];
let loader: GLTFLoader;
function decoder() {
  if (!loader) {
    const draco = new DRACOLoader().setDecoderPath("/draco/").setWorkerLimit(2);
    loader = new GLTFLoader().setDRACOLoader(draco);
  }
  return loader;
}
// Blender material slots let all six assets share a single weathering atlas.
function material(slot: string, n: number, map: T.Texture) {
  const col: Record<string, string> = {
    Hull: paint[n],
    Secondary: "#606f7b",
    Insignia: trim[n],
    Engine: "#363f47",
    Chrome: "#ccd6dd",
    Vent: "#536068",
    Bronze: "#9d8268",
  };
  if (slot === "Optics") return new T.MeshBasicMaterial({ color: lights[n] });
  const chrome = slot === "Chrome";
  const m = new T.MeshStandardMaterial({
    color: new T.Color(col[slot] || "#728693").multiplyScalar(
      slot === "Engine" ? 3.6 : 2.12,
    ),
    map,
    vertexColors: true,
    bumpMap: map,
    bumpScale: chrome ? 0.001 : 0.006,
    roughness: chrome ? 0.19 : 0.44,
    metalness: chrome ? 0.87 : 0.58,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
 float wear=texture2D(map,vMapUv).r;
 roughnessFactor=clamp(roughnessFactor+.15-.49*wear,.17,.82);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.49,.52),smoothstep(.48,.96,wear)*.6);`,
    );
  };
  return m;
}
function glow(
  root: T.Group,
  x: number,
  y: number,
  z: number,
  size: number,
  tint: string,
) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(tint) } },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v; uniform vec3 tint;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(tint,1.4*exp(-5.*r)*(1.-smoothstep(.63,1.,r)));}",
  });
  const lens = new T.Mesh(new T.PlaneGeometry(size, size), m);
  lens.position.set(x, y, z);
  root.add(lens);
}
export async function forge(
  name: string,
  n: number,
  atlas: T.Texture,
  progress: (event: ProgressEvent) => void,
) {
  const { scene } = await decoder().loadAsync(
    "/models/" + name.toLowerCase() + ".glb",
    progress,
  );
  scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      const source = o.material;
      o.material = material(source.name, n, atlas);
      source.dispose();
      o.castShadow = o.receiveShadow = true;
    }
  });
  const c = lights[n];
  const recessed = [2, 3, 4].includes(n);
  const eyeY = recessed ? 1.731 : 1.78,
    eyeZ = recessed ? 0.74 : 0.617;
  for (const x of [-0.096, 0.096]) glow(scene, x, eyeY, eyeZ, 0.17, c);
  // Wraparound cockpit glazing inset between two steel brows.
  if ([0, 2, 3].includes(n)) {
    const visor = new T.Group();
    visor.position.set(0, eyeY, eyeZ);
    for (const [y, height, depth, mat] of [
      [
        0,
        0.084,
        0,
        new T.MeshStandardMaterial({
          color: 0x08121a,
          metalness: 0.8,
          roughness: 0.18,
        }),
      ],
      [
        0.055,
        0.034,
        0.004,
        new T.MeshStandardMaterial({
          color: paint[n],
          metalness: 0.64,
          roughness: 0.34,
        }),
      ],
      [
        -0.05,
        0.022,
        0.002,
        new T.MeshStandardMaterial({ color: 0x52616a, metalness: 0.72 }),
      ],
      [0, 0.017, 0.008, new T.MeshBasicMaterial({ color: c })],
    ] as const) {
      const band = new T.Mesh(
        new T.CylinderGeometry(
          0.32 + depth,
          0.32 + depth,
          height,
          32,
          1,
          true,
          -0.77,
          1.54,
        ),
        mat,
      );
      band.position.set(0, y, -0.291);
      visor.add(band);
    }
    scene.add(visor);
  }
  const h = [0.928, 0.665, 0.776, 0, 0, 1.04][n];
  if (h)
    glow(
      scene,
      0,
      h,
      [1.18, 1.003, 0.992, 0, 0, 1.18][n],
      n === 0 ? 1.42 : 0.85,
      c,
    );
  const lamp = new T.PointLight(c, 0.3, 1.9);
  lamp.position.set(0, h || 1.78, h ? 1.39 : 0.799);
  scene.add(lamp);
  return {
    scene,
    tick: (t: number) => {
      lamp.intensity = (h ? 0.31 : 0.016) * (1 + 0.14 * Math.sin(2 * t));
    },
  };
}
