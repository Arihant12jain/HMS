import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * A single burst of gold dust that plays once when mounted, then stops rendering.
 * Used behind the booking confirmation checkmark. Skipped under prefers-reduced-motion.
 */
export default function GoldBurst({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const w = el.clientWidth || 200;
    const h = el.clientHeight || 200;
    renderer.setSize(w, h, false);
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 20);
    camera.position.z = 6;

    const COUNT = 70;
    const positions = new Float32Array(COUNT * 3);
    const velocities: THREE.Vector3[] = [];
    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.9 + Math.random() * 1.3;
      velocities.push(new THREE.Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, (Math.random() - 0.5) * 0.6));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xb08d57, size: 0.07, transparent: true, opacity: 1, depthWrite: false });
    scene.add(new THREE.Points(geo, mat));

    const DURATION = 1.4;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const k = 1 - Math.pow(1 - Math.min(t / DURATION, 1), 3); // ease-out distance
      for (let i = 0; i < COUNT; i++) {
        positions[i * 3] = velocities[i].x * k * 1.5;
        positions[i * 3 + 1] = velocities[i].y * k * 1.5 - k * k * 0.25;
        positions[i * 3 + 2] = velocities[i].z * k;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.max(0, 1 - Math.max(0, t - 0.5) / (DURATION - 0.5));
      renderer.render(scene, camera);
      if (t < DURATION) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
