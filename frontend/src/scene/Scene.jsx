import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { STOPS } from './stops';
import { CardBox, Desk, Gears, Inkwell, Ledger, Padlock } from './objects';

// A procedural reflection map (no downloads) so the brass reads as metal.
function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.4;
    pmrem.dispose();
    return () => { scene.environment = null; target.dispose(); };
  }, [gl, scene]);
  return null;
}

// Scroll progress (0..1) drives the camera along a smooth path through the stops.
function CameraRig({ progress, reduced }) {
  const { camera, size } = useThree();
  const curves = useMemo(() => ({
    pos: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.pos)), false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.look)), false, 'centripetal'),
  }), []);
  const smooth = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const p = useMemo(() => new THREE.Vector3(), []);
  const l = useMemo(() => new THREE.Vector3(), []);
  const portrait = size.width / size.height < 1;
  const stacked = portrait || size.width < 900; // text card sits below the scene
  // Distance to pull the camera back so the scene fits beside (or above) the text card.
  const dolly = portrait ? 1.5 : stacked ? 1.25 : Math.min(1.45, Math.max(1, 1500 / size.width));

  useEffect(() => {
    const move = (e) => { pointer.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 }; };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  // Shift the picture so objects sit beside the text card (right on desktop, upward when stacked).
  useEffect(() => {
    camera.fov = portrait ? 58 : stacked ? 46 : 40;
    if (stacked) camera.setViewOffset(size.width, size.height, 0, size.height * 0.16, size.width, size.height);
    else camera.setViewOffset(size.width, size.height, -(0.06 * size.width + 448) / 2, 0, size.width, size.height);
    camera.updateProjectionMatrix();
  }, [camera, size, portrait, stacked]);

  useFrame((_, dt) => {
    smooth.current = reduced ? progress.current : THREE.MathUtils.damp(smooth.current, progress.current, 3.5, dt);
    const t = THREE.MathUtils.clamp(smooth.current, 0, 1);
    curves.pos.getPoint(t, p);
    curves.look.getPoint(t, l);
    p.sub(l).multiplyScalar(dolly).add(l);
    if (!reduced) { p.x += pointer.current.x * 0.5; p.y -= pointer.current.y * 0.3; }
    camera.position.copy(p);
    camera.lookAt(l);
  });
  return null;
}

export default function Scene({ progress, active, api, reduced, onFail }) {
  const small = typeof window !== 'undefined' && window.innerWidth < 760;
  return (
    <Canvas
      shadows={!small}
      dpr={[1, small ? 1.25 : 1.75]}
      gl={{ antialias: !small, powerPreference: 'high-performance' }}
      camera={{ fov: 40, near: 0.1, far: 80, position: STOPS[0].pos }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (onFail) onFail(); })}
    >
      <color attach="background" args={['#12201a']} />
      <fog attach="fog" args={['#12201a', 16, 36]} />
      <Environment />
      <hemisphereLight args={['#f6e8c8', '#1f3a30', 0.55]} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={2.4}
        color="#ffe2b0"
        castShadow={!small}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.5} color="#9fb8d0" />
      <CameraRig progress={progress} reduced={reduced} />
      <Desk />
      <Ledger api={api} active={active === 'book'} reduced={reduced} />
      <CardBox api={api} active={active === 'cards'} reduced={reduced} />
      <Inkwell api={api} active={active === 'ink'} reduced={reduced} />
      <Gears api={api} active={active === 'cog'} reduced={reduced} />
      <Padlock api={api} active={active === 'lock'} reduced={reduced} />
    </Canvas>
  );
}
