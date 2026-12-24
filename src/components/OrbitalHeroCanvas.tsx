import React, { useEffect, useRef } from 'react';
import { isSafeHttpUrl } from '../services/portfolioService';

interface OrbitalHeroCanvasProps {
  portraitUrl?: string;
  portraitAlt?: string;
  portraitFocus?: string;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Generate a geodesic-like triangulated sphere wireframe using latitude/longitude rings
function buildGeodesicSphere(radius: number, latSteps = 7, lonSteps = 12): {
  vertices: Vec3[];
  edges: [number, number][];
} {
  const vertices: Vec3[] = [];
  const edges: [number, number][] = [];

  // North pole
  vertices.push({ x: 0, y: -radius, z: 0 });

  for (let i = 1; i < latSteps; i++) {
    const phi = (Math.PI * i) / latSteps;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const twist = (i % 2) * (Math.PI / lonSteps);

    for (let j = 0; j < lonSteps; j++) {
      const theta = (2 * Math.PI * j) / lonSteps + twist;
      vertices.push({
        x: radius * sinP * Math.cos(theta),
        y: -radius * cosP,
        z: radius * sinP * Math.sin(theta),
      });
    }
  }

  // South pole
  const southIdx = vertices.length;
  vertices.push({ x: 0, y: radius, z: 0 });

  // Connect north pole
  for (let j = 0; j < lonSteps; j++) {
    edges.push([0, 1 + j]);
  }

  // Connect rings & diagonal triangles
  for (let i = 0; i < latSteps - 1; i++) {
    const ringStart = 1 + i * lonSteps;
    for (let j = 0; j < lonSteps; j++) {
      const nextJ = (j + 1) % lonSteps;
      edges.push([ringStart + j, ringStart + nextJ]);

      if (i < latSteps - 2) {
        const nextRingStart = ringStart + lonSteps;
        edges.push([ringStart + j, nextRingStart + j]);
        if (i % 2 === 0) {
          edges.push([ringStart + nextJ, nextRingStart + j]);
        } else {
          edges.push([ringStart + j, nextRingStart + nextJ]);
        }
      }
    }
  }

  // Connect south pole
  const lastRingStart = 1 + (latSteps - 2) * lonSteps;
  for (let j = 0; j < lonSteps; j++) {
    edges.push([lastRingStart + j, southIdx]);
  }

  return { vertices, edges };
}

function buildOctahedronCore(size: number): {
  vertices: Vec3[];
  edges: [number, number][];
  faces: number[][];
} {
  const vertices: Vec3[] = [
    { x: size, y: 0, z: 0 },
    { x: -size, y: 0, z: 0 },
    { x: 0, y: size, z: 0 },
    { x: 0, y: -size, z: 0 },
    { x: 0, y: 0, z: size },
    { x: 0, y: 0, z: -size },
  ];
  const edges: [number, number][] = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  const faces: number[][] = [
    [0, 2, 4], [0, 4, 3], [1, 4, 2], [1, 3, 4],
    [0, 5, 2], [0, 3, 5], [1, 2, 5], [1, 5, 3],
  ];
  return { vertices, edges, faces };
}

function buildRing(rx: number, rz: number, segments = 90): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push({ x: Math.cos(a) * rx, y: 0, z: Math.sin(a) * rz });
  }
  return pts;
}

function rotatePoint(p: Vec3, ax: number, ay: number, az = 0): Vec3 {
  let { x, y, z } = p;
  // Rotate around X
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  let y1 = y * cx - z * sx;
  let z1 = y * sx + z * cx;
  y = y1;
  z = z1;

  // Rotate around Y
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  let x2 = x * cy + z * sy;
  let z2 = -x * sy + z * cy;
  x = x2;
  z = z2;

  // Rotate around Z
  if (az !== 0) {
    const cz = Math.cos(az);
    const sz = Math.sin(az);
    const x3 = x * cz - y * sz;
    const y3 = x * sz + y * cz;
    x = x3;
    y = y3;
  }

  return { x, y, z };
}

export function OrbitalHeroCanvas({
  portraitUrl,
  portraitAlt = 'Adeniran Samuel portrait',
  portraitFocus = '50% 20%',
  className = '',
}: OrbitalHeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, dragX: 0, dragY: 0, dragging: false, lastX: 0, lastY: 0 });
  const hasValidPortrait = isSafeHttpUrl(portraitUrl);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const sphere = buildGeodesicSphere(1, 7, 12);
    const core = buildOctahedronCore(0.56);
    const ringCyan = buildRing(1.38, 1.38, 96);
    const ringIndigo = buildRing(1.72, 1.72, 96);
    const ringOuter = buildRing(2.02, 2.02, 108);

    // Deterministic ambient dust particles inside the orbital volume
    const particles: { x: number; y: number; r: number; speed: number; alpha: number; color: string }[] = [];
    for (let i = 0; i < 48; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const rand1 = seed / 233280;
      const seed2 = (seed * 9301 + 49297) % 233280;
      const rand2 = seed2 / 233280;
      particles.push({
        x: rand1,
        y: rand2,
        r: 0.9 + (i % 3) * 0.7,
        speed: 0.12 + (i % 5) * 0.04,
        alpha: 0.18 + (i % 4) * 0.14,
        color: i % 4 === 0 ? '#818CF8' : i % 3 === 0 ? '#BAE6FD' : '#38BDF8',
      });
    }

    let rafId = 0;
    let time = 0;
    let currentRotX = 0.28;
    let currentRotY = 0.35;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { w, h };
    };

    const project = (p: Vec3, cx: number, cy: number, scale: number) => {
      const perspective = 5.4;
      const depth = perspective / (perspective - p.z);
      return {
        x: cx + p.x * scale * depth,
        y: cy + p.y * scale * depth,
        z: p.z,
        depth,
      };
    };

    const renderFrame = (dt: number) => {
      const { w, h } = resize();
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const baseScale = Math.min(w, h) * (hasValidPortrait ? 0.24 : 0.23);

      if (!prefersReduced) {
        time += dt;
      }

      // Ambient radial depth glow (navy-tinted, not pure black neon wash)
      const radial = ctx.createRadialGradient(cx, cy, baseScale * 0.1, cx, cy, baseScale * 2.5);
      radial.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      radial.addColorStop(0.5, 'rgba(14, 165, 233, 0.06)');
      radial.addColorStop(1, 'rgba(7, 20, 38, 0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, w, h);

      // Ambient stars/nodes
      for (const pt of particles) {
        const px = pt.x * w;
        const py = ((pt.y + (prefersReduced ? 0 : time * 0.004 * pt.speed)) % 1) * h;
        const twinkle = prefersReduced ? 1 : 0.65 + 0.35 * Math.sin(time * pt.speed * 4 + pt.x * 20);
        ctx.globalAlpha = pt.alpha * twinkle;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Smooth pointer tilt + gentle auto-rotation
      const ptr = pointerRef.current;
      const autoY = prefersReduced ? 0.45 : time * 0.26;
      const targetX = 0.28 + ptr.targetY * 0.35 + ptr.dragY;
      const targetY = autoY + ptr.targetX * 0.45 + ptr.dragX;
      currentRotX += (targetX - currentRotX) * 0.08;
      currentRotY += (targetY - currentRotY) * 0.08;

      const drawRing = (
        pts: Vec3[],
        tiltX: number,
        tiltZ: number,
        color: string,
        lineWidth: number,
        satelliteAngle: number,
        satelliteColor: string,
        alphaBase: number,
      ) => {
        ctx.beginPath();
        let first = true;
        for (const p of pts) {
          const rp = rotatePoint(p, tiltX + currentRotX * 0.25, currentRotY * 0.2, tiltZ);
          const pr = project(rp, cx, cy, baseScale);
          if (first) {
            ctx.moveTo(pr.x, pr.y);
            first = false;
          } else {
            ctx.lineTo(pr.x, pr.y);
          }
        }
        ctx.strokeStyle = color;
        ctx.globalAlpha = alphaBase;
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // Orbiting node on the ring
        const satPos = {
          x: Math.cos(satelliteAngle) * pts[0].x,
          y: 0,
          z: Math.sin(satelliteAngle) * pts[0].x,
        };
        const rSat = rotatePoint(satPos, tiltX + currentRotX * 0.25, currentRotY * 0.2, tiltZ);
        const pSat = project(rSat, cx, cy, baseScale);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = satelliteColor;
        ctx.beginPath();
        ctx.arc(pSat.x, pSat.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(pSat.x, pSat.y, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };

      // Outer tilted rings (behind sphere depth)
      drawRing(ringOuter, 1.15, -0.35, '#38BDF8', 1, time * 0.42 + 1.1, '#BAE6FD', 0.22);
      drawRing(ringIndigo, 0.72, 0.62, '#818CF8', 1.4, -time * 0.55 + 2.4, '#C4B5FD', 0.48);

      // Only draw heavy geodesic sphere + core when no portrait occupies the center aperture,
      // OR keep a delicate scaled orbital wireframe halo around the uploaded portrait!
      const sphereRadiusMultiplier = hasValidPortrait ? 1.24 : 1.0;

      if (!hasValidPortrait) {
        // Inner translucent crystal octahedron core
        const coreProjected = core.vertices.map((v) =>
          project(rotatePoint(v, -currentRotX * 0.9, -currentRotY * 1.15, 0.4), cx, cy, baseScale),
        );
        const sortedFaces = core.faces
          .map((face) => {
            const avgZ = (coreProjected[face[0]].z + coreProjected[face[1]].z + coreProjected[face[2]].z) / 3;
            return { face, avgZ };
          })
          .sort((a, b) => a.avgZ - b.avgZ);

        for (const { face, avgZ } of sortedFaces) {
          ctx.beginPath();
          ctx.moveTo(coreProjected[face[0]].x, coreProjected[face[0]].y);
          ctx.lineTo(coreProjected[face[1]].x, coreProjected[face[1]].y);
          ctx.lineTo(coreProjected[face[2]].x, coreProjected[face[2]].y);
          ctx.closePath();
          const opacity = 0.08 + ((avgZ + 0.6) / 1.2) * 0.18;
          ctx.fillStyle = `rgba(56, 189, 248, ${Math.max(0.05, Math.min(0.28, opacity))})`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      // Geodesic wireframe sphere
      const projVerts = sphere.vertices.map((v) =>
        project(
          rotatePoint(
            { x: v.x * sphereRadiusMultiplier, y: v.y * sphereRadiusMultiplier, z: v.z * sphereRadiusMultiplier },
            currentRotX,
            currentRotY,
          ),
          cx,
          cy,
          baseScale,
        ),
      );

      for (const [a, b] of sphere.edges) {
        const va = projVerts[a];
        const vb = projVerts[b];
        const avgZ = (va.z + vb.z) / 2;
        const normalized = Math.max(0, Math.min(1, (avgZ / sphereRadiusMultiplier + 1) / 2));
        const alpha = hasValidPortrait
          ? 0.06 + normalized * 0.24
          : 0.14 + normalized * 0.62;
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = hasValidPortrait ? 0.8 : 0.75 + normalized * 0.65;
        ctx.beginPath();
        ctx.moveTo(va.x, va.y);
        ctx.lineTo(vb.x, vb.y);
        ctx.stroke();
      }

      // Crisp inner cyan orbital ring crossing the front plane
      drawRing(ringCyan, 1.32, 0.28, '#22D3EE', 1.5, time * 0.72, '#38BDF8', 0.68);
    };

    let lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      renderFrame(dt);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    renderFrame(0);
    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(loop);
    }

    const handleResize = () => {
      if (prefersReduced) renderFrame(0);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [hasValidPortrait]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerRef.current.targetX = nx;
    pointerRef.current.targetY = ny;

    if (pointerRef.current.dragging) {
      const dx = e.clientX - pointerRef.current.lastX;
      const dy = e.clientY - pointerRef.current.lastY;
      pointerRef.current.dragX += dx * 0.008;
      pointerRef.current.dragY += dy * 0.008;
      pointerRef.current.lastX = e.clientX;
      pointerRef.current.lastY = e.clientY;
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerRef.current.dragging = true;
    pointerRef.current.lastX = e.clientX;
    pointerRef.current.lastY = e.clientY;
  };

  const onPointerUp = () => {
    pointerRef.current.dragging = false;
  };

  return (
    <div
      className={`relative select-none touch-pan-y cursor-grab active:cursor-grabbing ${className}`}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      aria-label="Interactive orbital wireframe graphic representing Adeniran Samuel's front-end engineering craft"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Dynamically Synchronized Portrait Aperture inside the Orbital Rings when uploaded */}
      {hasValidPortrait && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-44 h-44 sm:w-56 sm:h-56 lg:w-64 lg:h-64 rounded-full p-1.5 bg-gradient-to-br from-[#38BDF8]/70 via-[#818CF8]/40 to-[#0F2544] shadow-2xl">
            <img
              src={portraitUrl!.trim()}
              alt={portraitAlt}
              referrerPolicy="no-referrer"
              style={{ objectPosition: portraitFocus }}
              className="w-full h-full object-cover rounded-full bg-[#0A1B33] border-2 border-[#071426]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
