import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * A slowly turning armillary sphere: thin gold rings around a navy core, with one bead
 * travelling along the inner ring. It leans a little toward the pointer.
 *
 * Quiet by design: it pauses off-screen and in hidden tabs, renders a single still frame
 * under prefers-reduced-motion, and renders nothing if WebGL is unavailable.
 */
export default function ArmillarySphere({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the hero simply has no scene
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 8);

    scene.add(new THREE.AmbientLight(0xfff4e0, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xb08d57, 1.1);
    rim.position.set(-5, -2, -3);
    scene.add(rim);

    const gold = new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.75, roughness: 0.32 });
    const goldDark = new THREE.MeshStandardMaterial({ color: 0x8a6b3d, metalness: 0.7, roughness: 0.38 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x1f2a44, metalness: 0.35, roughness: 0.45 });
    const geometries: THREE.BufferGeometry[] = [];
    const ring = (radius: number, tube: number, mat: THREE.Material) => {
      const g = new THREE.TorusGeometry(radius, tube, 20, 160);
      geometries.push(g);
      return new THREE.Mesh(g, mat);
    };

    const root = new THREE.Group();
    scene.add(root);

    // Outer meridian, equator and inner ring, each on its own tilt so they sweep past one another.
    const outer = new THREE.Group();
    outer.add(ring(2.5, 0.022, goldDark));
    const equator = ring(2.5, 0.03, gold);
    equator.rotation.x = Math.PI / 2;
    outer.add(equator);

    const middle = new THREE.Group();
    middle.add(ring(1.9, 0.02, gold));
    middle.rotation.set(0.5, 0, 0.35);

    const inner = new THREE.Group();
    inner.add(ring(1.3, 0.018, goldDark));
    inner.rotation.set(-0.7, 0.4, 0);

    // The bead that travels along the inner ring.
    const beadGeo = new THREE.SphereGeometry(0.09, 24, 24);
    geometries.push(beadGeo);
    const bead = new THREE.Mesh(beadGeo, gold);
    inner.add(bead);

    const coreGeo = new THREE.SphereGeometry(0.42, 40, 40);
    geometries.push(coreGeo);
    const core = new THREE.Mesh(coreGeo, navy);

    root.add(outer, middle, inner, core);
    root.rotation.x = 0.25;

    const size = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    let raf = 0;
    let last = performance.now();
    let t = 0;
    let visible = true;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      root.rotation.y += dt * 0.12;
      outer.rotation.y -= dt * 0.05;
      middle.rotation.y += dt * 0.09;
      inner.rotation.z -= dt * 0.16;
      bead.position.set(Math.cos(t * 0.9) * 1.3, Math.sin(t * 0.9) * 1.3, 0);
      tilt.x += (pointer.y * 0.25 - tilt.x) * 0.04;
      tilt.y += (pointer.x * 0.35 - tilt.y) * 0.04;
      root.rotation.x = 0.25 + tilt.x;
      camera.position.x = tilt.y;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduce || raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    if (reduce) {
      bead.position.set(1.3, 0, 0);
      renderer.render(scene, camera);
    } else {
      window.addEventListener('pointermove', onMove, { passive: true });
      start();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(el);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      geometries.forEach((g) => g.dispose());
      [gold, goldDark, navy].forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
