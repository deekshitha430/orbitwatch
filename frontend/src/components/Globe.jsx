import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

// ──────────────────────────────────────────────────────────────
// Coordinate conversion: geographic → 3D Cartesian
// Earth normalised to radius = 1. Altitude scales linearly.
// ──────────────────────────────────────────────────────────────
function toVec3(lat, lon, alt) {
  const r = 1 + Math.max(alt, 180) / 6371;
  const phi   = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta)
  );
}

function altColor(alt, isRisk) {
  if (isRisk)       return new THREE.Color('#ef4444');
  if (alt < 600)    return new THREE.Color('#6366f1');
  if (alt < 2000)   return new THREE.Color('#06b6d4');
  if (alt < 20000)  return new THREE.Color('#10b981');
  return               new THREE.Color('#f59e0b');
}

// ──────────────────────────────────────────────────────────────
// Earth sphere — dark blue with tactical grid overlay
// ──────────────────────────────────────────────────────────────
function Earth() {
  const groupRef = useRef();
  useFrame((_, dt) => {
    groupRef.current.rotation.y += dt * 0.025;
  });
  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhongMaterial color="#0b1f3a" emissive="#030c18" shininess={25} />
      </mesh>
      {/* Latitude/longitude grid — gives it a radar/tactical look */}
      <mesh>
        <sphereGeometry args={[1.003, 36, 18]} />
        <meshBasicMaterial color="#1a5c9e" wireframe transparent opacity={0.11} />
      </mesh>
      {/* Atmosphere glow */}
      <mesh>
        <sphereGeometry args={[1.06, 32, 32]} />
        <meshPhongMaterial
          color="#1d6fa4"
          transparent
          opacity={0.07}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
// Satellite cloud — InstancedMesh for high-performance rendering
// of 1 000+ objects in a single draw call
// ──────────────────────────────────────────────────────────────
function SatelliteCloud({ satellites, riskIds, onSelect }) {
  const meshRef = useRef();
  const dummy   = useMemo(() => new THREE.Object3D(), []);
  const count   = satellites.length;

  useFrame(() => {
    if (!meshRef.current || count === 0) return;
    satellites.forEach((sat, i) => {
      dummy.position.copy(toVec3(sat.lat, sat.lon, sat.alt));
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, altColor(sat.alt, riskIds.has(sat.id)));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor)
      meshRef.current.instanceColor.needsUpdate = true;
  });

  if (count === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[null, null, count]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.instanceId != null) onSelect(satellites[e.instanceId]);
      }}
    >
      <sphereGeometry args={[0.009, 6, 6]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

// ──────────────────────────────────────────────────────────────
// Pulsing conjunction alert rings around high-risk objects
// ──────────────────────────────────────────────────────────────
function ConjunctionRings({ conjunctions, satellites }) {
  const satMap = useMemo(
    () => Object.fromEntries(satellites.map((s) => [s.id, s])),
    [satellites]
  );
  const ringRef = useRef(0);

  useFrame((_, dt) => {
    ringRef.current = (ringRef.current + dt) % (Math.PI * 2);
  });

  const critPairs = conjunctions.filter((c) => c.risk === 'CRITICAL' || c.risk === 'HIGH');

  return (
    <>
      {critPairs.slice(0, 8).map((c) => {
        const s1 = satMap[c.sat1_id];
        if (!s1) return null;
        const pos = toVec3(s1.lat, s1.lon, s1.alt);
        return (
          <mesh key={`${c.sat1_id}-${c.sat2_id}`} position={pos}>
            <ringGeometry args={[0.025, 0.032, 24]} />
            <meshBasicMaterial
              color={c.risk === 'CRITICAL' ? '#ef4444' : '#f97316'}
              transparent
              opacity={0.7}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </>
  );
}

// ──────────────────────────────────────────────────────────────
// Main Globe component — exported
// ──────────────────────────────────────────────────────────────
export default function Globe({ satellites, conjunctions, onSelect }) {
  const riskIds = useMemo(() => {
    const ids = new Set();
    conjunctions
      .filter((c) => c.risk === 'CRITICAL' || c.risk === 'HIGH')
      .forEach((c) => { ids.add(c.sat1_id); ids.add(c.sat2_id); });
    return ids;
  }, [conjunctions]);

  return (
    <Canvas
      camera={{ position: [0, 0, 4.5], fov: 45 }}
      style={{ background: 'transparent' }}
      gl={{ antialias: true, alpha: true }}
    >
      {/* Deep space stars */}
      <Stars radius={80} depth={50} count={6000} factor={3} saturation={0} fade />

      {/* Lighting */}
      <ambientLight intensity={0.15} />
      <directionalLight position={[5, 3, 5]} intensity={1.2} color="#c8d8ff" />
      <pointLight position={[-5, -2, -5]} intensity={0.4} color="#2060a0" />

      <Earth />
      <SatelliteCloud
        satellites={satellites}
        riskIds={riskIds}
        onSelect={onSelect}
      />
      <ConjunctionRings conjunctions={conjunctions} satellites={satellites} />

      <OrbitControls
        enablePan={false}
        minDistance={1.8}
        maxDistance={12}
        rotateSpeed={0.4}
        zoomSpeed={0.6}
        autoRotate={satellites.length === 0}
        autoRotateSpeed={0.3}
      />
    </Canvas>
  );
}
