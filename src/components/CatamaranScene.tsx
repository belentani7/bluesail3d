import { useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import * as THREE from 'three';
import type { Group, ShaderMaterial } from 'three';

export type BoatMode = 'sailing' | 'anchor' | 'party';
export type CameraView = 'orbit' | 'deck' | 'aerial';
export type BoatHotspot = 'barbecue' | 'sunbed' | 'bow-net';
export type RenderQuality = 'auto' | 'high' | 'eco';
type EffectiveQuality = 'balanced' | 'high' | 'eco';
type DepartureLight = 'morning' | 'day' | 'sunset';

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return reduced;
}

const waterVertex = `
varying vec2 vUv;
varying float vWave;
uniform float uTime;
void main() {
  vUv = uv;
  vec3 p = position;
  float t = uTime;
  float w1 = sin(p.x * 0.19 + t * 0.58) * 0.21;
  float w2 = sin(p.y * 0.27 - t * 0.42) * 0.13;
  float w3 = sin((p.x + p.y) * 0.085 + t * 0.25) * 0.18;
  float w4 = cos(p.x * 0.34 - p.y * 0.14 + t * 0.8) * 0.035;
  float w5 = sin(p.x * 0.82 + p.y * 0.24 + t * 1.22) * 0.018;
  p.z += w1 + w2 + w3 + w4 + w5;
  vWave = w1 + w2 + w3 + w4 + w5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const waterFragment = `
varying vec2 vUv;
varying float vWave;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSun;
void main() {
  vec2 uv = vUv * 32.0;
  float ripple1 = sin(uv.x * 0.47 + uv.y * 0.31 + uTime * 0.68);
  float ripple2 = cos(uv.y * 0.62 - uv.x * 0.16 - uTime * 0.42);
  float caustic = pow(max(0.0, 0.5 + 0.25 * ripple1 + 0.25 * ripple2), 7.0);
  float depth = smoothstep(-0.45, 0.6, vWave);
  vec3 water = mix(uDeep, uShallow, depth * 0.62);
  float sunGlint = pow(max(0.0, sin(uv.x * 0.24 + uv.y * 0.09 + uTime * 0.52)), 24.0);
  float windStreak = pow(max(0.0, cos(uv.x * 0.73 - uv.y * 0.17 + uTime * 0.78)), 18.0);
  float crestLight = smoothstep(0.22, 0.66, vWave) * 0.08;
  water += uSun * (caustic * 0.29 + sunGlint * 0.23 + windStreak * 0.1 + crestLight);
  float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(0.0, 0.1, 1.0-vUv.y);
  gl_FragColor = vec4(water * (0.87 + depth * 0.16) * edgeFade, 1.0);
}`;

function Water({ mode, light, reduceMotion, quality }: { mode: BoatMode; light: DepartureLight; reduceMotion: boolean; quality: EffectiveQuality }) {
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#0b627c') },
    uShallow: { value: new THREE.Color('#51c3c2') },
    uSun: { value: new THREE.Color('#ffe0a3') },
  }), []);
  useEffect(() => {
    uniforms.uDeep.value.set(light === 'sunset' ? '#143d59' : '#0b627c');
    uniforms.uShallow.value.set(light === 'sunset' ? '#57a8ad' : '#51c3c2');
    uniforms.uSun.value.set(light === 'morning' ? '#cce7d7' : light === 'sunset' ? '#ffad70' : '#ffe0a3');
  }, [light, uniforms]);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.uTime.value = reduceMotion ? 0 : clock.elapsedTime * (mode === 'party' ? 1.3 : 0.82); });
  const segments = quality === 'high' ? 160 : quality === 'eco' ? 72 : 112;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]} receiveShadow>
    <planeGeometry args={[210, 210, segments, segments]}/>
    <shaderMaterial ref={material} vertexShader={waterVertex} fragmentShader={waterFragment} uniforms={uniforms} side={THREE.DoubleSide}/>
  </mesh>;
}

const sparkleVertex = `
attribute float aPhase;
attribute float aSize;
uniform float uTime;
uniform float uIntensity;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y += sin(position.x * 0.17 + uTime * 0.42 + aPhase) * 0.022;
  p.y += cos(position.z * 0.2 - uTime * 0.31 + aPhase) * 0.016;
  float shimmer = pow(0.5 + 0.5 * sin(uTime * 1.8 + aPhase), 5.0);
  vAlpha = (0.16 + shimmer * 0.72) * uIntensity;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * (300.0 / max(8.0, -mvPosition.z));
  gl_Position = projectionMatrix * mvPosition;
}`;

const sparkleFragment = `
varying float vAlpha;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  float glow = smoothstep(0.5, 0.03, radius);
  gl_FragColor = vec4(0.76, 0.94, 0.9, glow * vAlpha * 0.48);
}`;

function SeaSparkles({ mode, reduceMotion, quality }: { mode: BoatMode; reduceMotion: boolean; quality: EffectiveQuality }) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const count = quality === 'high' ? 230 : quality === 'eco' ? 55 : 130;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    let seed = 18371;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * 72;
      positions[i * 3 + 1] = -0.18 + random() * 0.025;
      positions[i * 3 + 2] = (random() - 0.5) * 58;
      phases[i] = random() * Math.PI * 2;
      sizes[i] = 1.4 + random() * 2.4;
    }
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    points.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    points.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return points;
  }, [quality]);

  useFrame(({ clock }) => {
    if (!material.current) return;
    material.current.uniforms.uTime.value = reduceMotion ? 0 : clock.elapsedTime;
    material.current.uniforms.uIntensity.value = mode === 'party' ? 1.2 : mode === 'anchor' ? 0.68 : 0.92;
  });

  return <points geometry={geometry} frustumCulled={false}>
    <shaderMaterial ref={material} vertexShader={sparkleVertex} fragmentShader={sparkleFragment} transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uTime: { value: 0 }, uIntensity: { value: 1 } }}/>
  </points>;
}

function Hull({ z }: { z: number }) {
  const geometry = useMemo(() => {
    // Station model: a long, fine entry bow, full midship section and tapered transom.
    const stations = [
      [-5.65, 0.04, 0.48], [-5.35, 0.25, 0.62], [-4.75, 0.43, 0.68],
      [-3.7, 0.53, 0.72], [-2.0, 0.58, 0.74], [0.0, 0.60, 0.74],
      [2.0, 0.59, 0.72], [3.65, 0.53, 0.68], [4.65, 0.42, 0.62], [5.25, 0.24, 0.55], [5.48, 0.12, 0.52],
    ];
    const around = 16;
    const positions: number[] = [];
    const indices: number[] = [];
    stations.forEach(([x, beam, depth]) => {
      for (let j = 0; j < around; j++) {
        const a = (j / around) * Math.PI * 2;
        const chine = Math.cos(a);
        // Slightly flattened bilges, rounded shoulders and a lifted bow rocker.
        const y = 0.62 + chine * depth * 0.5 + Math.max(0, -x / 5.65) * 0.12;
        const zOff = Math.sin(a) * beam;
        positions.push(x, y, zOff);
      }
    });
    for (let i = 0; i < stations.length - 1; i++) {
      for (let j = 0; j < around; j++) {
        const a = i * around + j;
        const b = i * around + (j + 1) % around;
        const c = (i + 1) * around + j;
        const d = (i + 1) * around + (j + 1) % around;
        indices.push(a, c, b, b, c, d);
      }
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  }, []);
  return <group position={[0, 0, z]}>
    <mesh name={z < 0 ? 'port-hull' : 'starboard-hull'} geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial color="#f4f3ed" roughness={0.24} metalness={0.035} clearcoat={0.82} clearcoatRoughness={0.13}/>
    </mesh>
    <mesh position={[0, 0.9, 0]}><boxGeometry args={[9.55, 0.07, 0.82]}/><meshStandardMaterial color="#fbfaf4" roughness={0.3}/></mesh>
    <mesh position={[0, 0.28, 0]}><boxGeometry args={[8.8, 0.045, 0.035]}/><meshStandardMaterial color="#0d5966" metalness={0.18} roughness={0.32}/></mesh>
    <mesh position={[5.06, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.15, 0.30, 16]}/><meshStandardMaterial color="#303a3a" metalness={0.72} roughness={0.27}/></mesh>
    <mesh position={[5.23, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.085, 0.085, 0.035, 16]}/><meshStandardMaterial color="#89918b" metalness={0.8} roughness={0.23}/></mesh>
  </group>;
}

function Wake({ mode, reduceMotion }: { mode: BoatMode; reduceMotion: boolean }) {
  const sheetMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const ripples = useRef<Group>(null);
  const sheet = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(4.45, -0.42);
    shape.bezierCurveTo(7.1, -0.55, 9.1, -1.15, 11.8, -1.48);
    shape.bezierCurveTo(14.1, -1.78, 16.4, -1.48, 18.1, -0.96);
    shape.bezierCurveTo(16.4, -0.54, 14.1, -0.43, 11.8, -0.83);
    shape.bezierCurveTo(9.1, -0.72, 7.1, 0.4, 4.45, 0.42);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 20);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (sheetMaterial.current) {
      sheetMaterial.current.opacity = reduceMotion ? (mode === 'anchor' ? 0.025 : 0.1) : mode === 'anchor' ? 0.025 : 0.075 + 0.045 * (0.5 + 0.5 * Math.sin(t * 1.35));
    }
    if (reduceMotion) return;
    ripples.current?.children.forEach((child, index) => {
      const phase = (t * 0.22 + index * 0.5) % 1;
      child.scale.setScalar(0.68 + phase * 2.55);
      const mesh = child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      mesh.material.opacity = (mode === 'anchor' ? 0.025 : 0.15) * (1 - phase);
    });
  });

  return <group>
    <mesh geometry={sheet} position={[0, -0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <meshBasicMaterial ref={sheetMaterial} color="#d9f4ec" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide}/>
    </mesh>
    <group ref={ripples}>
      {[0, 1, 2, 3].map(index => <mesh key={index} position={[4.5, -0.27, index % 2 === 0 ? -1.42 : 1.42]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.23, 40]}/>
        <meshBasicMaterial color="#d9f4ec" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide}/>
      </mesh>)}
    </group>
  </group>;
}

function Rail({ z }: { z: number }) {
  return <group>
    {Array.from({ length: 13 }, (_, i) => {
      const x = -4.55 + i * 0.76;
      return <mesh key={i} position={[x, 1.55, z]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.7, 8]}/>
        <meshStandardMaterial color="#d4d0c3" metalness={0.62} roughness={0.27}/>
      </mesh>;
    })}
    <mesh position={[0, 1.89, z]}><boxGeometry args={[9.35, 0.035, 0.035]}/><meshStandardMaterial color="#e4e2d9" metalness={0.58} roughness={0.29}/></mesh>
  </group>;
}

function HotspotMarker({ position, onSelect }: { position: [number, number, number]; onSelect: () => void }) {
  return <group position={position}>
    <mesh onClick={event => { event.stopPropagation(); onSelect(); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <sphereGeometry args={[0.19, 20, 20]}/>
      <meshStandardMaterial color="#df765a" emissive="#8e3828" emissiveIntensity={0.6} roughness={0.3}/>
    </mesh>
    <mesh raycast={() => null}><torusGeometry args={[0.22, 0.025, 8, 28]}/><meshBasicMaterial color="#fffaf0" transparent opacity={0.92}/></mesh>
    <mesh position={[0,0,0.205]} raycast={() => null}><boxGeometry args={[0.035,0.15,0.025]}/><meshBasicMaterial color="#fffaf0"/></mesh>
    <mesh position={[0,0,0.205]} raycast={() => null}><boxGeometry args={[0.15,0.035,0.025]}/><meshBasicMaterial color="#fffaf0"/></mesh>
  </group>;
}

function Catamaran({ mode, onHotspot, reduceMotion }: { mode: BoatMode; onHotspot: (spot: BoatHotspot) => void; reduceMotion: boolean }) {
  const root = useRef<Group>(null);
  const partyLights = useRef<Group>(null);
  const sailRig = useRef<Group>(null);
  const bimini = useRef<Group>(null);
  const sail = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-0.58, 1.15); s.lineTo(-0.25, 5.25); s.lineTo(3.42, 1.15); s.closePath();
    return new THREE.ShapeGeometry(s, 1);
  }, []);
  const jib = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-0.32, 1.28); s.lineTo(-3.3, 3.93); s.lineTo(-2.9, 1.28); s.closePath();
    return new THREE.ShapeGeometry(s, 1);
  }, []);
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = clock.elapsedTime;
    if (reduceMotion) {
      root.current.position.set(0, 0.06, 0);
      root.current.rotation.set(0, -0.13, 0);
      sailRig.current?.rotation.set(0, 0, 0);
      bimini.current?.rotation.set(0, 0, 0);
      if (partyLights.current) {
        partyLights.current.visible = mode === 'party';
        partyLights.current.children.forEach(child => { if (child instanceof THREE.PointLight) child.intensity = 2.5; });
      }
      return;
    }
    const seaState = mode === 'anchor' ? 0.48 : mode === 'party' ? 1.18 : 1;
    const swell = Math.sin(t * 0.74 + Math.sin(t * 0.18) * 0.55);
    root.current.position.y = swell * 0.105 * seaState + Math.sin(t * 1.61) * 0.012 * seaState;
    root.current.position.x = Math.sin(t * 0.2) * 0.12;
    root.current.rotation.z = Math.sin(t * 0.47 + 0.35) * 0.019 * seaState;
    root.current.rotation.x = Math.sin(t * 0.39 + 1.1) * 0.016 * seaState;
    root.current.rotation.y = -0.13 + Math.sin(t * 0.22) * 0.022 * seaState;
    if (sailRig.current) {
      sailRig.current.rotation.z = Math.sin(t * 0.58 + 0.6) * 0.011 * seaState;
      sailRig.current.rotation.x = Math.cos(t * 0.46) * 0.018 * seaState;
    }
    if (bimini.current) {
      bimini.current.rotation.z = Math.sin(t * 0.42 + 1.2) * 0.007 * seaState;
      bimini.current.rotation.x = Math.cos(t * 0.36) * 0.01 * seaState;
    }
    if (partyLights.current) {
      partyLights.current.visible = mode === 'party';
      partyLights.current.children.forEach((child, index) => {
        if (child instanceof THREE.PointLight) child.intensity = 1.6 + 2.6 * (0.5 + 0.5 * Math.sin(t * 2.1 + index * 1.8));
      });
    }
  });
  return <group ref={root} position={[0, 0.06, 0]} rotation={[0, -0.13, 0]}>
    <Hull z={-2.27}/><Hull z={2.27}/>
    {/* Crossbeams and bridge deck: the twin hulls stay visibly separated end-to-end. */}
    {[-4.15,-2.65,-1.0,0.85,2.7,4.15].map((x,i)=><mesh key={i} name={`crossbeam-${i}`} position={[x,0.98,0]} castShadow><boxGeometry args={[0.2,0.22,4.7]}/><meshStandardMaterial color="#d8d5ca" metalness={0.26} roughness={0.37}/></mesh>)}
    <mesh position={[0,1.03,0]} castShadow receiveShadow><boxGeometry args={[9.65,0.24,3.95]}/><meshStandardMaterial color="#f5f1e6" roughness={0.46}/></mesh>
    <mesh position={[-4.28,0.98,0]} rotation={[0,0,Math.PI/2]}><planeGeometry args={[2.9,4.1,18,18]}/><meshStandardMaterial color="#b6dbd0" transparent opacity={0.68} side={THREE.DoubleSide} roughness={0.68}/></mesh>
    {[-1.44,-0.48,0.48,1.44].map((z,i)=><mesh key={i} position={[0,1.17,z]}><boxGeometry args={[9.35,0.018,0.022]}/><meshStandardMaterial color="#bcaa8c" roughness={0.74}/></mesh>)}
    <Rail z={-2.02}/><Rail z={2.02}/>
    {/* Passenger benches, aft bar and open social deck. */}
    {[-3.5,-2.25,2.0,3.2].map((x,i)=><group key={i} position={[x,1.18,0]}>
      {[-1.15,1.15].map((z,j)=><group key={j} position={[0,0,z]}><mesh castShadow><boxGeometry args={[0.82,0.12,0.54]}/><meshStandardMaterial color={i%2?'#ded7c8':'#e7e2d5'} roughness={0.82}/></mesh><mesh position={[0,0.24,-0.19]}><boxGeometry args={[0.82,0.43,0.11]}/><meshStandardMaterial color="#d7d0c0" roughness={0.83}/></mesh><mesh position={[0,0.25,0.16]}><boxGeometry args={[0.04,0.4,0.04]}/><meshStandardMaterial color="#9c9c90" metalness={0.58}/></mesh></group>)}
    </group>)}
    <group position={[3.45,1.25,0]}><mesh castShadow><boxGeometry args={[1.05,0.43,2.05]}/><meshStandardMaterial color="#e5e0d4" roughness={0.7}/></mesh><mesh position={[-0.2,0.25,0]}><boxGeometry args={[0.64,0.09,1.45]}/><meshStandardMaterial color="#30585a" roughness={0.35}/></mesh><mesh position={[0.64,0.43,0]}><boxGeometry args={[0.11,0.35,0.11]}/><meshStandardMaterial color="#394247" metalness={0.62}/></mesh><mesh position={[0.64,0.63,0]}><boxGeometry args={[0.82,0.07,1.28]}/><meshStandardMaterial color="#242b2b" emissive={mode==='party'?'#bc583f':'#000000'} emissiveIntensity={mode==='party'?0.4:0}/></mesh></group>
    <group ref={sailRig}>
      <mesh position={[-0.27,3.32,-0.36]} castShadow><cylinderGeometry args={[0.065,0.075,4.58,12]}/><meshStandardMaterial color="#dedbd1" metalness={0.27} roughness={0.4}/></mesh>
      <mesh geometry={sail} position={[-0.2,0,-0.36]} castShadow><meshPhysicalMaterial color="#fff9e9" roughness={0.83} side={THREE.DoubleSide} transparent opacity={0.96}/></mesh>
      <mesh geometry={jib} position={[-0.2,0,-0.36]} castShadow><meshPhysicalMaterial color="#f1ead7" roughness={0.86} side={THREE.DoubleSide} transparent opacity={0.84}/></mesh>
      <mesh position={[0.95,1.85,-2.36]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.018,0.018,4.4,6]}/><meshStandardMaterial color="#bbb5a7"/></mesh>
      <mesh position={[2.9,1.68,1.64]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.018,0.018,4.15,6]}/><meshStandardMaterial color="#bbb5a7"/></mesh>
      <mesh position={[-0.3,5.58,-0.36]}><boxGeometry args={[0.09,0.38,0.09]}/><meshStandardMaterial color="#d13d36"/></mesh>
      {/* Four spreader pairs and stays give the photographed tall, workboat rig its scale. */}
      {[2.05,2.72,3.39,4.06].map((y,i)=><group key={i} position={[-0.26,y,-0.36]}>
        <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.024,0.035,3.4-i*0.18,8]}/><meshStandardMaterial color="#c4c2bb" metalness={0.46} roughness={0.4}/></mesh>
        {[-1,1].map(side=><mesh key={side} position={[side*(1.35-i*0.08),0.09,0]} rotation={[0,0,side*0.25]}><cylinderGeometry args={[0.009,0.009,1.55,6]}/><meshStandardMaterial color="#777e80" metalness={0.42} roughness={0.48}/></mesh>)}
      </group>)}
      {[-2.1,2.1].map((z,i)=><mesh key={i} position={[-0.25,3.28,z-0.36]} rotation={[0,0,-0.23]}><cylinderGeometry args={[0.018,0.018,5.0,6]}/><meshStandardMaterial color="#69777a" metalness={0.43} roughness={0.42}/></mesh>)}
    </group>
    <group ref={bimini} position={[1.18,2.38,0]}>
      {[-1.62,1.62].map(z=><mesh key={z} position={[0,-0.42,z]}><cylinderGeometry args={[0.035,0.035,1.55,8]}/><meshStandardMaterial color="#a2a39b" metalness={0.6}/></mesh>)}
      <mesh position={[0,0.26,0]} rotation={[0,0,0.025]}><boxGeometry args={[2.6,0.08,3.65]}/><meshStandardMaterial color="#f3f0e6" roughness={0.88} side={THREE.DoubleSide}/></mesh>
      {[-1,1].map(z=><mesh key={z} position={[0,-0.08,z*1.15]}><boxGeometry args={[2.4,0.03,0.05]}/><meshStandardMaterial color="#b6b2a6" metalness={0.43}/></mesh>)}
    </group>
    {/* Bow trampoline stretched between the hulls, boarding ladders and stern platforms. */}
    <mesh position={[-4.7,0.98,0]}><boxGeometry args={[1.55,0.045,3.6]}/><meshStandardMaterial color="#dcebe3" roughness={0.78}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*1.7,0.88,-0.34]}><mesh rotation={[0,0,0.08]}><boxGeometry args={[0.65,0.08,0.95]}/><meshStandardMaterial color="#eeeae0"/></mesh><mesh position={[0,-0.25,0.37]}><boxGeometry args={[0.07,0.55,0.07]}/><meshStandardMaterial color="#adb5b2" metalness={0.63}/></mesh><mesh position={[0,-0.5,0.58]}><boxGeometry args={[0.82,0.055,0.58]}/><meshStandardMaterial color="#e1ddd2"/></mesh></group>)}
    <HotspotMarker position={[3.5,2.0,0]} onSelect={() => onHotspot('barbecue')}/>
    <HotspotMarker position={[-0.1,2.05,-0.4]} onSelect={() => onHotspot('sunbed')}/>
    <HotspotMarker position={[-5.05,1.65,-0.4]} onSelect={() => onHotspot('bow-net')}/>
    <group ref={partyLights}>{[-2.3,-0.8,1.1,2.7].map((x,i)=><pointLight key={i} position={[x,2.25,0]} color={i%2?'#ff5661':'#4ce6e3'} intensity={3.5} distance={3}/>)}</group>
  </group>;
}

function Coastline({ light }: { light: DepartureLight }) {
  const meshes = useMemo(() => {
    const columns = 64;
    const rows = 28;
    const xMin = -62;
    const xMax = 62;
    const xSpan = xMax - xMin;
    const depth = 45;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const ridge: number[] = [];
    const coastZ: number[] = [];
    const rock = new THREE.Color('#93836a');
    const scrub = new THREE.Color('#718052');
    const sand = new THREE.Color('#b7a27e');

    for (let ix = 0; ix <= columns; ix++) {
      const x = xMin + xSpan * ix / columns;
      const edge = -18.8 + Math.sin(x * 0.11) * 1.25 + Math.sin(x * 0.31) * 0.48 + Math.cos(x * 0.57) * 0.18;
      const crown = 2.8 + Math.sin(x * 0.15 + 0.5) * 1.2 + Math.sin(x * 0.43) * 0.62 + Math.cos(x * 0.79) * 0.34;
      coastZ.push(edge);
      ridge.push(crown);
    }

    for (let iz = 0; iz <= rows; iz++) {
      const depthRatio = iz / rows;
      for (let ix = 0; ix <= columns; ix++) {
        const x = xMin + xSpan * ix / columns;
        const index = iz * (columns + 1) + ix;
        const wave = Math.sin(x * 0.12 + depthRatio * 3.1) * 1.1 + Math.cos(x * 0.29 - depthRatio * 2.2) * 0.48;
        const y = ridge[ix] + depthRatio * (2.7 + Math.sin(x * 0.05) * 1.0) + wave * depthRatio;
        const z = coastZ[ix] - depth * depthRatio;
        positions.push(x, y, z);
        const slope = iz === 0 ? 0.34 : Math.max(0, Math.min(1, depthRatio * 1.25 + 0.08 * Math.sin(x * 0.18)));
        const tint = (ix % 7 === 0 ? sand : scrub).clone().lerp(rock, 1 - slope);
        colors.push(tint.r, tint.g, tint.b);
        if (iz < rows && ix < columns) {
          const a = index;
          const b = index + 1;
          const c = index + columns + 1;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }

    const terrain = new THREE.BufferGeometry();
    terrain.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrain.setIndex(indices);
    terrain.computeVertexNormals();

    const wallPositions: number[] = [];
    const wallColors: number[] = [];
    const wallIndices: number[] = [];
    for (let ix = 0; ix <= columns; ix++) {
      const x = xMin + xSpan * ix / columns;
      const top = ridge[ix];
      const edge = coastZ[ix];
      const bottom = -2.1 - 0.24 * Math.sin(x * 0.22);
      for (let j = 0; j < 4; j++) {
        const t = j / 3;
        const rough = Math.sin(x * 0.77 + j * 1.7) * 0.16;
        wallPositions.push(x, bottom + (top - bottom) * t, edge + rough * (1 - t));
        const color = rock.clone().lerp(sand, j === 0 ? 0.22 : 0.04).multiplyScalar(0.94 + 0.09 * Math.sin(ix * 0.71 + j));
        wallColors.push(color.r, color.g, color.b);
        if (ix < columns && j < 3) {
          const a = ix * 4 + j;
          const b = (ix + 1) * 4 + j;
          wallIndices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const cliff = new THREE.BufferGeometry();
    cliff.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
    cliff.setAttribute('color', new THREE.Float32BufferAttribute(wallColors, 3));
    cliff.setIndex(wallIndices);
    cliff.computeVertexNormals();
    return { terrain, cliff };
  }, []);
  return <group>
    <mesh geometry={meshes.cliff} castShadow>
      <meshStandardMaterial color={light === 'sunset' ? '#fff2dc' : '#ffffff'} vertexColors flatShading roughness={0.94} side={THREE.DoubleSide}/>
    </mesh>
    <mesh geometry={meshes.terrain} castShadow receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.96} side={THREE.DoubleSide}/>
    </mesh>
  </group>;
}
function CameraRig({ view, controls, reduceMotion }: { view: CameraView; controls: RefObject<any>; reduceMotion: boolean }) {
  const { camera, size } = useThree();
  const transition = useRef(false);
  const destination = useRef(new THREE.Vector3());
  const focus = useRef(new THREE.Vector3(0, 1.3, 0));
  const mediumScreen = size.width > 680 && size.width <= 960;
  const mediumFrameOffset = mediumScreen ? -3.0 : 0;
  const mediumCameraScale = mediumScreen ? 1.16 : 1;
  useEffect(() => {
    const preset = view === 'deck'
      ? { position: [5.7, 4.0, 7.3], focusY: 1.0 }
      : view === 'aerial'
        ? { position: [0.2, 15.2, 8.2], focusY: 1.3 }
        : { position: [12, 7.2, 13], focusY: 1.3 };
    destination.current.set(
      mediumFrameOffset + preset.position[0] * mediumCameraScale,
      preset.focusY + (preset.position[1] - preset.focusY) * mediumCameraScale,
      preset.position[2] * mediumCameraScale,
    );
    focus.current.set(mediumFrameOffset, preset.focusY, 0);
    transition.current = true;
  }, [view, mediumCameraScale, mediumFrameOffset]);
  useFrame((_, delta) => {
    if (!controls.current || !transition.current) return;
    const c = controls.current;
    if (reduceMotion) {
      camera.position.copy(destination.current);
      c.target.copy(focus.current);
      c.update?.();
      transition.current = false;
      return;
    }
    camera.position.lerp(destination.current, Math.min(1, delta * 1.6));
    c.target.lerp(focus.current, Math.min(1, delta * 1.8));
    if (camera.position.distanceTo(destination.current) < 0.04) transition.current = false;
  });
  return null;
}

export default function CatamaranScene({ mode, departure, camera, quality, onHotspot }: { mode: BoatMode; departure: DepartureLight; camera: CameraView; quality: EffectiveQuality; onHotspot: (spot: BoatHotspot) => void }) {
  const reduceMotion = useReducedMotion();
  const controls = useRef<any>(null);
  const ambience = departure === 'sunset' ? '#d7a083' : departure === 'morning' ? '#a5d1d1' : '#aecfd0';
  return <>
    <color attach="background" args={[ambience]}/>
    <Sky distance={450000} sunPosition={departure==='sunset'?[-7,1,3]:departure==='morning'?[-2,5,4]:[4,6,3]} inclination={0.48} azimuth={0.22} turbidity={7} rayleigh={2.6} mieCoefficient={0.004} mieDirectionalG={0.82}/>
    <ambientLight intensity={0.74}/><hemisphereLight args={['#e4f4f5','#50645c',0.95]}/>
    <directionalLight position={departure==='sunset'?[-7,8,4]:[6,11,5]} intensity={departure==='sunset'?2.7:2.15} color={departure==='sunset'?'#ffd0a0':'#fff3d5'} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}/>
    <fog attach="fog" args={[ambience,40,105]}/>
    <Water mode={mode} light={departure} reduceMotion={reduceMotion} quality={quality}/><SeaSparkles mode={mode} reduceMotion={reduceMotion} quality={quality}/><Coastline light={departure}/><Catamaran mode={mode} onHotspot={onHotspot} reduceMotion={reduceMotion}/><Wake mode={mode} reduceMotion={reduceMotion}/>
    <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={8} maxDistance={27} minPolarAngle={0.35} maxPolarAngle={1.48} enableDamping={!reduceMotion} dampingFactor={0.065} rotateSpeed={0.58}/>
    <CameraRig view={camera} controls={controls} reduceMotion={reduceMotion}/>
  </>;
}
