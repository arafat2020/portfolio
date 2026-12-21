"use client";
import { useEffect, useRef } from "react";
import * as T from "three";

export default function HangarFX() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
      });
    } catch {
      return;
    }
    const camera = new T.PerspectiveCamera(52, 1, 0.1, 30),
      scene = new T.Scene();
    camera.position.z = 9;
    scene.add(new T.HemisphereLight(0xbdeaff, 0x192630, 1.7));
    const sun = new T.DirectionalLight(0xcbe7ff, 3);
    sun.position.set(3, 5, -1);
    scene.add(sun);
    const drone = new T.Group();
    scene.add(drone);
    const body = new T.MeshStandardMaterial({
      color: 0x253444,
      metalness: 0.35,
    });
    const lamp = new T.MeshBasicMaterial({ color: 0xff7528 });
    function block(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: T.Material = body,
    ) {
      const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      o.position.set(x, y, z);
      drone.add(o);
      return o;
    }
    block(0, 0, 0, 0.36, 0.16, 0.29);
    block(
      0,
      -0.08,
      0.15,
      0.17,
      0.044,
      0.05,
      new T.MeshBasicMaterial({ color: 0xbcf3ff }),
    );
    for (const s of [-1, 1]) {
      block(s * 0.25, 0, 0, 0.23, 0.042, 0.08);
      block(s * 0.34, 0.018, 0, 0.17, 0.12, 0.25);
      block(s * 0.34, 0.018, 0.132, 0.11, 0.024, 0.012, lamp);
      const fan = new T.Mesh(
        new T.CylinderGeometry(0.17, 0.17, 0.035, 18),
        body,
      );
      fan.position.set(s * 0.34, 0.1, 0);
      drone.add(fan);
    }
    const cone = new T.Mesh(
      new T.ConeGeometry(0.37, 1.75, 20, 1, true),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying float v;void main(){gl_FragColor=vec4(.56,.8,1.,.31*v*v);}",
      }),
    );
    cone.position.y = -0.91;
    drone.add(cone);
    const drops = new Float32Array(6 * 550);
    for (let i = 0; i < drops.length; i += 6) {
      drops[i] = Math.random() * 30 - 15;
      drops[i + 1] = Math.random() * 15 - 7.5;
      drops[i + 2] = drops[i + 5] = Math.random() * 8 - 5;
      drops[i + 3] = drops[i] + 0.024;
      drops[i + 4] = drops[i + 1] + 0.14;
    }
    const geometry = new T.BufferGeometry(),
      coords = new T.BufferAttribute(drops, 3);
    geometry.setAttribute("position", coords);
    const rain = new T.LineSegments(
      geometry,
      new T.LineBasicMaterial({
        color: 0x92bcd0,
        opacity: 0.11,
        transparent: true,
      }),
    );
    scene.add(rain);
    let tx = 0,
      ty = 0;
    function move(e: PointerEvent) {
      tx = (e.clientX / innerWidth - 0.5) * 0.5;
      ty = (e.clientY / innerHeight - 0.5) * 0.28;
    }
    window.addEventListener("pointermove", move);
    const resize = new ResizeObserver(() => {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.3));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    });
    resize.observe(el);
    let frame = 0,
      t = 0,
      last = performance.now();
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - last < 31) return;
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      t += dt;
      camera.position.x += (tx - camera.position.x) * 0.1;
      camera.position.y += (ty - camera.position.y) * 0.1;
      const mobile = innerWidth <= 900;
      drone.scale.setScalar(mobile ? 0.36 : 0.72);
      drone.position.set(
        mobile
          ? -1.14 + 0.53 * Math.sin(t * 0.47)
          : -0.65 + 1.4 * Math.sin(t * 0.38),
        1.57 + 0.48 * Math.cos(t * 0.67),
        0.4 * Math.sin(t * 0.63),
      );
      drone.rotation.set(
        0.16,
        0.48 * Math.cos(t * 0.44),
        0.12 * Math.sin(t * 0.67),
      );
      for (let i = 0; i < drops.length; i += 6) {
        drops[i + 1] -= dt * 6;
        drops[i] -= dt;
        if (drops[i + 1] < -7.5) {
          drops[i + 1] += 15;
          drops[i] += 2.5;
        }
        drops[i + 4] = drops[i + 1] + 0.14;
        drops[i + 3] = drops[i] + 0.024;
      }
      coords.needsUpdate = true;
      renderer.render(scene, camera);
    }
    draw(last);
    return () => {
      resize.disconnect();
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);
  return <canvas ref={canvas} className="weather" />;
}
