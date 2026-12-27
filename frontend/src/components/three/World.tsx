import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor, useTexture } from "@react-three/drei";
import { iceGeometry } from "./geometry";
import * as T from "three";
import { useMemo, useRef, useEffect, useState } from "react";
import { get, pointer, useApp } from "../../store";
import { water as waterFragment, surface } from "../../shaders/water";
import { vertex, fragment } from "../../shaders/ice";

function Glacier() {
  const group = useRef<T.Group>(null!),
    water = useRef<T.Group>(null!),
    drops = useRef<T.InstancedMesh>(null!),
    rings = useRef<T.Group>(null!);
  const scene = useApp((s) => s.env);
  const [crystal, sky] = useTexture([
    "/textures/ice.webp",
    "/textures/" + (scene || "void") + ".webp",
  ]);
  const q = useApp((s) => s.quality);
  const geo = useMemo(() => iceGeometry(q), [q]);
  useEffect(() => () => geo.dispose(), [geo]);
  const iceMat = useRef<T.ShaderMaterial>(null!),
    poolMat = useRef<T.ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      seconds: { value: 0 },
      crystal: { value: crystal },
      sky: { value: sky },
      p: { value: 0 },
      heat: { value: 0 },
      warm: { value: 0 },
      hit: { value: new T.Vector2() },
    }),
    [crystal, sky],
  );
  const dummy = useMemo(() => new T.Object3D(), []);
  const time = useRef(0);
  // Fiber copies uniform descriptors. Animate the material instances directly.
  useFrame(({ viewport }, dt) => {
    const { progress: p, env, reduced, mode, screen, heat, playing } = get();
    if (!reduced && (screen !== "Play" || playing))
      time.current += Math.min(dt, 0.05);
    const t = time.current,
      w = viewport.width,
      h = viewport.height;
    const mobile = w / h < 0.87,
      home = screen === "Home";
    const k = Math.min(
      w * (mobile ? 0.176 : 0.122),
      h * (mobile ? 0.122 : home ? 0.193 : 0.166),
    );
    const g = group.current;
    const x = home ? (mobile ? 0 : w * 0.205) : 0,
      y = home && mobile ? h * 0.155 : h * 0.047;
    const floor = home && mobile ? -0.05 * h : -h * (home ? 0.314 : 0.245);
    g.position.set(
      x,
      T.MathUtils.lerp(
        y + 0.048 * k * Math.sin(t * 1.05),
        floor,
        1 - Math.pow(1 - p, 1.16),
      ),
      0,
    );
    g.scale.setScalar(k);
    g.rotation.set(
      (0.29 + 0.045 * Math.cos(t * 0.55) + pointer.y * 0.12) * (1 - p),
      -0.73 + 0.065 * Math.sin(t * 0.47) + pointer.x * 0.18,
      (-0.19 + 0.034 * Math.cos(t * 0.72)) * (1 - p),
    );
    g.visible = p < 1;
    const u = iceMat.current.uniforms;
    u.p.value = p;
    u.seconds.value = t;
    const sun = mode === 3 && screen === "Play" ? heat : 0;
    u.warm.value = T.MathUtils.damp(
      u.warm.value,
      Math.max(sun, p ** 5, [0, 0.03, 0.69, 0.07, 0.94, 0.12][env]),
      4,
      dt,
    );
    u.heat.value = T.MathUtils.damp(
      u.heat.value,
      playing && mode === 0 && pointer.down ? 1 : sun,
      8,
      dt,
    );
    u.hit.value.set(
      mode === 3
        ? 2 - heat * 2
        : T.MathUtils.clamp(pointer.x * w * 0.44, -k, k),
      mode === 3
        ? 0.55
        : T.MathUtils.clamp(
            pointer.y * h * 0.44 - g.position.y,
            -k * (1 - p),
            k * (1 - p),
          ),
    );
    poolMat.current.uniforms.seconds.value = t;
    poolMat.current.uniforms.warm.value = u.warm.value;
    poolMat.current.uniforms.p.value = p;
    water.current.position.set(x, floor, 0);
    water.current.scale.setScalar(k);
    water.current.visible = p > 0;
    const size = 0.32 + 1.72 * Math.sqrt(p);
    const pool = water.current.children[0];
    pool.scale.set(size, 0.023 + p * 0.035, size * 0.72);
    rings.current.children.forEach((r, i) => {
      const f = (t * 0.47 + i / 4) % 1;
      r.scale.setScalar(size * (0.27 + f));
      (r as T.Mesh<T.RingGeometry, T.MeshBasicMaterial>).material.opacity =
        (1 - f) * 0.46;
    });
    for (let i = 0; i < 36; i++) {
      const f = (t * (0.6 + (i % 4) * 0.12) + i * 0.618) % 1;
      const r = (1 - p) ** 0.42,
        b = i * 9.7;
      const sy = (g.position.y - floor) / k;
      dummy.position.set(
        Math.sin(b) * r * (1 + f * 0.17),
        Math.max(0, (sy + 0.24 * Math.sin(i)) * (1 - f * f)),
        Math.cos(b) * r,
      );
      const radius =
        (p > 0 && p < 0.995 ? 0.021 + 0.019 * Math.sin(i) : 0) *
        (i % 6 === 0 ? 2 : 1);
      dummy.scale.set(radius, radius * (1 + f), radius);
      dummy.rotation.set(i % 6 === 0 ? i : 0, f * b, 0);
      dummy.updateMatrix();
      drops.current.setMatrixAt(i, dummy.matrix);
    }
    drops.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <group ref={group}>
        <mesh geometry={geo}>
          <shaderMaterial
            ref={iceMat}
            uniforms={uniforms}
            vertexShader={vertex}
            fragmentShader={fragment}
            transparent
          />
        </mesh>
      </group>
      <group ref={water}>
        <mesh>
          <sphereGeometry args={[1, 64, 10]} />
          <shaderMaterial
            ref={poolMat}
            uniforms={uniforms}
            vertexShader={surface}
            fragmentShader={waterFragment}
            transparent
            depthWrite={false}
          />
        </mesh>
        <group ref={rings}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation-x={-Math.PI / 2} position-y={0.06}>
              <ringGeometry args={[0.992, 1, 96]} />
              <meshBasicMaterial color="#adf0ff" transparent />
            </mesh>
          ))}
        </group>
        <instancedMesh
          args={[undefined, undefined, 36]}
          ref={drops}
          frustumCulled={false}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshPhongMaterial
            transparent
            opacity={0.74}
            color="#a3ddff"
            specular="white"
          />
        </instancedMesh>
      </group>
      <ambientLight intensity={1.35} />
      <directionalLight position={[3, 5, 2]} intensity={3} />
    </>
  );
}
function Dust() {
  const env = useApp((s) => s.env),
    q = useApp((s) => s.quality);
  const { width, height } = useThree((s) => s.viewport);
  const amount = (q + 1) * [110, 290, 80, 300, 95, 470][env];
  const points = useRef<T.Points>(null!);
  const data = useMemo(
    () =>
      Float32Array.from(
        { length: amount * 3 },
        (_, i) => (Math.random() - 0.5) * [width * 1.4, height * 1.4, 4][i % 3],
      ),
    [amount, width, height],
  );
  useFrame((_, dt) => {
    if (get().reduced) return;
    for (let i = 1; i < data.length; i += 3) {
      data[i] +=
        Math.min(dt, 0.06) *
        [0.055, -0.45, 0.09, -3, 0.48, 0.012][env] *
        (0.7 + (i % 5) * 0.18);
      if (Math.abs(data[i]) > height * 0.7) data[i] *= -0.99;
    }
    points.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={env === 1 ? 0.028 : 0.014}
        transparent
        opacity={env === 5 ? 0.95 : 0.6}
        color={[2, 4].includes(env) ? "#ffd39a" : "#d2edff"}
      />
    </points>
  );
}
export default function World() {
  const q = useApp((s) => s.quality);
  const [active, show] = useState(true),
    [factor, adjust] = useState(1);
  useEffect(() => {
    const change = () => show(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 36 }}
      frameloop={active ? "always" : "never"}
      dpr={Math.max(
        0.7,
        Math.min(devicePixelRatio, [1, 1.35, 1.7, 2][q]) * factor,
      )}
      gl={{ preserveDrawingBuffer: true, alpha: true, antialias: q > 0 }}
    >
      <PerformanceMonitor
        onDecline={() => adjust(0.78)}
        onIncline={() => adjust(1)}
      />
      <AdaptiveDpr />
      <Glacier />
      <Dust />
    </Canvas>
  );
}
