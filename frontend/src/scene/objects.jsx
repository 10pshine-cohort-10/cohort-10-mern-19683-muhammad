import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const COLORS = {
  desk: '#1f3a30', oxblood: '#5c1f1b', brass: '#b8893a', bone: '#f4ecd8', walnut: '#5b3a21', ink: '#0e1a24',
};
const SERIF = '"Cormorant Garamond", Georgia, serif';

// Pointer handlers shared by every clickable part of the scene.
const hot = (id, api) => ({
  onPointerOver: (e) => { e.stopPropagation(); api.setHover(id); document.body.style.cursor = 'pointer'; },
  onPointerOut: () => { api.setHover(null); document.body.style.cursor = ''; },
  onClick: (e) => { e.stopPropagation(); api.select(id); },
});
const grow = (obj, on, dt, amount = 1.05) => obj.scale.setScalar(THREE.MathUtils.damp(obj.scale.x, on ? amount : 1, 7, dt));

function Brass(props) {
  return <meshStandardMaterial color={COLORS.brass} metalness={0.8} roughness={0.34} {...props} />;
}

// Procedural ruled-paper texture, so the scene needs no image downloads.
function usePageTexture(side) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 704;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  useEffect(() => {
    const draw = () => {
      const ctx = texture.image.getContext('2d');
      ctx.fillStyle = COLORS.bone;
      ctx.fillRect(0, 0, 512, 704);
      ctx.strokeStyle = 'rgba(100,140,170,0.5)';
      ctx.lineWidth = 2;
      for (let y = 128; y < 690; y += 36) { ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(488, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(160,50,40,0.55)';
      ctx.beginPath(); ctx.moveTo(side === 'left' ? 440 : 72, 24); ctx.lineTo(side === 'left' ? 440 : 72, 680); ctx.stroke();
      ctx.fillStyle = '#2a2118';
      ctx.font = `600 54px ${SERIF}`;
      ctx.fillText(side === 'left' ? 'The Ledger' : 'Entries', side === 'left' ? 60 : 100, 90);
      ctx.font = `400 26px ${SERIF}`;
      const lines = side === 'left'
        ? ['Groceries', 'Ideas for the week', 'Letters to answer', 'Recipes', 'Reading list']
        : ['Mon  Plan the garden', 'Tue  Call the printer', 'Wed  Draft the essay', 'Thu  Order paper stock'];
      lines.forEach((line, i) => ctx.fillText(line, side === 'left' ? 60 : 100, 160 + i * 36 * 2 - 6));
      texture.needsUpdate = true;
    };
    draw();
    if (document.fonts && document.fonts.load) document.fonts.load(`600 54px ${SERIF}`).then(draw).catch(() => {});
    return () => texture.dispose();
  }, [texture, side]);

  return texture;
}

export function Desk() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={COLORS.desk} roughness={0.95} />
      </mesh>
      <gridHelper args={[60, 120, '#35604f', '#2a4b3e']} position-y={0.003} />
      <Ruler />
    </group>
  );
}

function Ruler() {
  const ticks = useRef();
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 41; i += 1) {
      const long = i % 5 === 0;
      dummy.position.set(-4 + i * 0.2, 0.063, long ? 6.22 : 6.27);
      dummy.scale.set(1, 1, long ? 1 : 0.55);
      dummy.updateMatrix();
      ticks.current.setMatrixAt(i, dummy.matrix);
    }
    ticks.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.03, 6.05]}>
        <boxGeometry args={[8.6, 0.06, 0.78]} />
        <meshStandardMaterial color="#c8a35a" roughness={0.7} />
      </mesh>
      <instancedMesh ref={ticks} args={[null, null, 41]} frustumCulled={false}>
        <boxGeometry args={[0.014, 0.004, 0.18]} />
        <meshBasicMaterial color="#3b2a12" />
      </instancedMesh>
    </group>
  );
}

// Hero: an open ledger. Click it to enter the app.
export function Ledger({ api, active, reduced }) {
  const group = useRef();
  const flap = useRef();
  const left = usePageTexture('left');
  const right = usePageTexture('right');

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (!reduced) {
      group.current.position.y = 0.05 + Math.sin(t * 0.9) * 0.05;
      group.current.rotation.y = Math.sin(t * 0.35) * 0.05;
      flap.current.rotation.z = 0.14 + Math.sin(t * 0.8) * 0.07;
    }
    grow(group.current, active, dt, 1.035);
  });

  return (
    <group ref={group} {...hot('book', api)}>
      <mesh castShadow receiveShadow position={[0, 0.07, 0]}>
        <boxGeometry args={[4.7, 0.14, 3.3]} />
        <meshStandardMaterial color={COLORS.oxblood} roughness={0.55} />
      </mesh>
      {[[-2.3, 1.6], [2.3, 1.6], [-2.3, -1.6], [2.3, -1.6]].map(([x, z]) => (
        <mesh key={`${x}${z}`} castShadow position={[x, 0.09, z]}>
          <boxGeometry args={[0.34, 0.2, 0.34]} />
          <Brass />
        </mesh>
      ))}
      <group position={[-1.15, 0.26, 0]} rotation-z={-0.03}>
        <mesh castShadow receiveShadow><boxGeometry args={[2.15, 0.2, 2.95]} /><meshStandardMaterial color="#e9dfc6" roughness={0.9} /></mesh>
        <mesh position-y={0.101} rotation-x={-Math.PI / 2}><planeGeometry args={[2.1, 2.9]} /><meshStandardMaterial map={left} roughness={0.9} /></mesh>
      </group>
      <group position={[1.15, 0.26, 0]} rotation-z={0.03}>
        <mesh castShadow receiveShadow><boxGeometry args={[2.15, 0.2, 2.95]} /><meshStandardMaterial color="#e9dfc6" roughness={0.9} /></mesh>
        <mesh position-y={0.101} rotation-x={-Math.PI / 2}><planeGeometry args={[2.1, 2.9]} /><meshStandardMaterial map={right} roughness={0.9} /></mesh>
      </group>
      <mesh position={[0, 0.3, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 3.0, 16]} />
        <meshStandardMaterial color={COLORS.oxblood} roughness={0.5} />
      </mesh>
      <group ref={flap} position={[0.05, 0.4, 0]}>
        <mesh position={[1.02, 0, 0]} rotation-x={-Math.PI / 2} castShadow>
          <planeGeometry args={[2.05, 2.85]} />
          <meshStandardMaterial map={right} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[0.35, 0.42, 1.72]} rotation-x={0.2}>
        <boxGeometry args={[0.1, 0.02, 0.7]} />
        <meshStandardMaterial color="#8c2a24" roughness={0.6} />
      </mesh>
    </group>
  );
}

// Notes: a card-file tray whose index cards ripple gently.
export function CardBox({ api, active, reduced }) {
  const group = useRef();
  const cards = useRef();
  const shades = ['#f4ecd8', '#efe5cc', '#f7f0de', '#ebe0c4', '#f2e9d2'];

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const amp = active ? 0.09 : 0.035;
    if (!reduced) cards.current.children.forEach((c, i) => { c.rotation.x = -0.12 + Math.sin(t * 1.1 + i * 0.6) * amp; });
    grow(group.current, active, dt, 1.05);
  });

  return (
    <group ref={group} position={[5.4, 0, -0.8]} rotation-y={0.55} {...hot('cards', api)}>
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}><boxGeometry args={[1.7, 0.1, 3.1]} /><meshStandardMaterial color={COLORS.walnut} roughness={0.7} /></mesh>
      {[-0.81, 0.81].map((x) => (
        <mesh key={x} castShadow position={[x, 0.4, 0]}><boxGeometry args={[0.08, 0.7, 3.1]} /><meshStandardMaterial color={COLORS.walnut} roughness={0.7} /></mesh>
      ))}
      {[-1.51, 1.51].map((z) => (
        <mesh key={z} castShadow position={[0, 0.4, z]}><boxGeometry args={[1.7, 0.7, 0.08]} /><meshStandardMaterial color={COLORS.walnut} roughness={0.7} /></mesh>
      ))}
      <mesh position={[0, 0.34, 1.56]}><boxGeometry args={[0.7, 0.22, 0.03]} /><Brass /></mesh>
      <mesh position={[0, 0.34, 1.58]}><planeGeometry args={[0.56, 0.12]} /><meshStandardMaterial color={COLORS.bone} /></mesh>
      <group ref={cards}>
        {Array.from({ length: 10 }, (_, i) => (
          <group key={i} position={[0, 0.1, -1.2 + i * 0.27]}>
            <mesh castShadow position={[0, 0.45, 0]}><boxGeometry args={[1.45, 0.95, 0.025]} /><meshStandardMaterial color={shades[i % shades.length]} roughness={0.85} /></mesh>
            <mesh position={[0, 0.76, 0.014]}><planeGeometry args={[1.45, 0.02]} /><meshBasicMaterial color={COLORS.oxblood} /></mesh>
            <mesh position={[0, 0.6, 0.014]}><planeGeometry args={[1.3, 0.008]} /><meshBasicMaterial color="#6f93b0" /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Logging and craft: an inkwell with a quill that bobs, lifting when hovered.
export function Inkwell({ api, active, reduced }) {
  const group = useRef();
  const pen = useRef();

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const lift = active ? 0.18 : 0;
    const bob = reduced ? 0 : Math.sin(t * 1.2) * 0.04;
    pen.current.position.y = THREE.MathUtils.damp(pen.current.position.y, 0.62 + lift + bob, 6, dt);
    grow(group.current, active, dt, 1.06);
  });

  return (
    <group ref={group} position={[3.4, 0, -4.4]} {...hot('ink', api)}>
      <mesh castShadow position-y={0.28}><cylinderGeometry args={[0.6, 0.7, 0.56, 32]} /><meshStandardMaterial color={COLORS.ink} metalness={0.2} roughness={0.12} /></mesh>
      <mesh castShadow position-y={0.62}><cylinderGeometry args={[0.3, 0.36, 0.14, 24]} /><Brass /></mesh>
      <group ref={pen} position={[0.12, 0.62, 0]} rotation-z={-0.42}>
        <mesh castShadow position-y={1.1}><cylinderGeometry args={[0.045, 0.05, 2.2, 10]} /><meshStandardMaterial color="#2b1d12" roughness={0.5} /></mesh>
        <mesh castShadow position={[0, 2.35, 0]} scale={[0.26, 1.35, 0.04]}><sphereGeometry args={[0.5, 16, 12]} /><meshStandardMaterial color="#efe6d0" roughness={0.8} /></mesh>
      </group>
    </group>
  );
}

function gearGeometry(teeth, rOut, rIn, hole, depth) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    [[a, rIn], [a + step * 0.15, rOut], [a + step * 0.45, rOut], [a + step * 0.6, rIn]].forEach(([ang, r], j) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, hole, 0, Math.PI * 2, true);
  shape.holes.push(h);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 8 });
}

// Real-time sync: two meshing brass gears.
export function Gears({ api, active, reduced }) {
  const group = useRef();
  const big = useRef();
  const small = useRef();
  const bigGeo = useMemo(() => gearGeometry(12, 1, 0.82, 0.26, 0.22), []);
  const smallGeo = useMemo(() => gearGeometry(8, 0.66, 0.5, 0.16, 0.22), []);
  useEffect(() => () => { bigGeo.dispose(); smallGeo.dispose(); }, [bigGeo, smallGeo]);

  useFrame((_, dt) => {
    const speed = (active ? 0.9 : 0.25) * (reduced ? 0 : 1);
    big.current.rotation.z += dt * speed;
    small.current.rotation.z -= dt * speed * 1.5;
    grow(group.current, active, dt, 1.05);
  });

  return (
    <group ref={group} position={[-2.2, 0, -4.8]} rotation-x={-0.2} {...hot('cog', api)}>
      <mesh ref={big} geometry={bigGeo} position={[0, 1.02, 0]} castShadow><Brass /></mesh>
      <mesh ref={small} geometry={smallGeo} position={[1.62, 0.7, 0]} castShadow><Brass color="#a87a30" /></mesh>
    </group>
  );
}

// Privacy: a brass padlock whose shackle lifts when hovered.
export function Padlock({ api, active, reduced }) {
  const group = useRef();
  const shackle = useRef();

  useFrame(({ clock }, dt) => {
    if (!reduced) group.current.rotation.y = 0.35 + Math.sin(clock.elapsedTime * 0.6) * 0.08;
    shackle.current.position.y = THREE.MathUtils.damp(shackle.current.position.y, active ? 0.96 : 0.8, 6, dt);
    grow(group.current, active, dt, 1.06);
  });

  return (
    <group ref={group} position={[-5.2, 0, -0.6]} rotation-y={0.35} {...hot('lock', api)}>
      <mesh castShadow position-y={0.4}><boxGeometry args={[1.1, 0.8, 0.5]} /><Brass /></mesh>
      <group ref={shackle} position-y={0.8}>
        <mesh castShadow><torusGeometry args={[0.32, 0.075, 12, 28, Math.PI]} /><meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} /></mesh>
      </group>
      <mesh position={[0, 0.48, 0.255]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.09, 0.09, 0.02, 16]} /><meshStandardMaterial color="#1b1409" /></mesh>
      <mesh position={[0, 0.34, 0.257]}><boxGeometry args={[0.05, 0.2, 0.01]} /><meshStandardMaterial color="#1b1409" /></mesh>
    </group>
  );
}
