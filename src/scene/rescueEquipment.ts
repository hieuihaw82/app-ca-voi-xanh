import * as THREE from 'three';
import { DECK_Y, getWaveHeight, RESCUE_POST_POS } from './poolEnvironment';

export interface RescueEquipmentHandles {
  group: THREE.Group;
  buoyGroup: THREE.Group;
  buoyAnchor: THREE.Object3D;
  postAnchor: THREE.Object3D;
  updateBuoyAndRope: (
    buoyPos: THREE.Vector3,
    buoyTiltX: number,
    buoyTiltZ: number,
    ropeSlack: number,
    visible: boolean
  ) => void;
  updateParticles: (
    time: number,
    dt: number,
    emitOrigin: THREE.Vector3,
    intensity: number,
    underwaterSpread: boolean
  ) => void;
  triggerSplashBurst: (pos: THREE.Vector3) => void;
  dispose: () => void;
}

interface WaterParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  isBubble: boolean;
}

/**
 * Builds the composite Maritime Life Buoy, Zero-GC Dynamic Rescue Rope,
 * and InstancedMesh water bubble/splash particle system.
 */
export function buildRescueEquipment(): RescueEquipmentHandles {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- 1. Composite Maritime Life Buoy (Phao cứu sinh) ---
  const buoyGroup = new THREE.Group();
  const buoyOrangeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f97316'),
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.35,
    })
  );
  const bandWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f8fafc'),
      roughness: 0.22,
      metalness: 0.12,
    })
  );
  const grabRopeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e2e8f0'),
      roughness: 0.82,
      metalness: 0.0,
    })
  );
  const metalClipMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cbd5e1'),
      roughness: 0.25,
      metalness: 0.85,
    })
  );

  const ringRadius = 0.34;
  const tubeRadius = 0.088;

  // Primary buoyant torus
  const torusGeo = track(new THREE.TorusGeometry(ringRadius, tubeRadius, 16, 36));
  torusGeo.rotateX(Math.PI / 2);
  const torusMesh = new THREE.Mesh(torusGeo, buoyOrangeMat);
  torusMesh.castShadow = true;
  torusMesh.receiveShadow = true;
  buoyGroup.add(torusMesh);

  // 4 reflective white maritime safety stripes
  const bandGeo = track(new THREE.TorusGeometry(ringRadius, tubeRadius + 0.004, 12, 10, 0.36));
  bandGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(bandGeo, bandWhiteMat);
    band.rotation.y = i * (Math.PI / 2) - 0.18;
    buoyGroup.add(band);
  }

  // 4 perimeter grab-line rope loops
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI / 2) + 0.08;
    const a1 = (i + 1) * (Math.PI / 2) - 0.08;
    const aMid = (a0 + a1) * 0.5;
    const rOuter = ringRadius + tubeRadius + 0.025;
    const rLoop = rOuter + 0.065;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a0) * rOuter, 0.01, Math.sin(a0) * rOuter),
      new THREE.Vector3(Math.cos(aMid) * rLoop, -0.02, Math.sin(aMid) * rLoop),
      new THREE.Vector3(Math.cos(a1) * rOuter, 0.01, Math.sin(a1) * rOuter),
    ]);
    const loopGeo = track(new THREE.TubeGeometry(curve, 10, 0.011, 6, false));
    const loopMesh = new THREE.Mesh(loopGeo, grabRopeMat);
    buoyGroup.add(loopMesh);
  }

  // Metal shackle attachment ring on +X rim (facing pool edge rescue post)
  const shackleGeo = track(new THREE.TorusGeometry(0.032, 0.009, 8, 14));
  const shackle = new THREE.Mesh(shackleGeo, metalClipMat);
  shackle.position.set(ringRadius + tubeRadius + 0.01, 0, 0);
  buoyGroup.add(shackle);

  const buoyAnchor = new THREE.Object3D();
  buoyAnchor.position.set(0, 0.25, 0);
  buoyGroup.add(buoyAnchor);

  group.add(buoyGroup);

  const postAnchor = new THREE.Object3D();
  postAnchor.position.set(RESCUE_POST_POS.x - 0.15, RESCUE_POST_POS.y + 0.55, RESCUE_POST_POS.z);
  group.add(postAnchor);

  // --- 2. Dynamic Rescue Rope (Zero-GC Segmented InstancedMesh Cylinder Chain) ---
  const ropeSegments = 28;
  const ropeSegGeo = track(new THREE.CylinderGeometry(0.013, 0.013, 1.0, 8));
  const ropeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fef08a'), // high-visibility floating polypropylene yellow rope
      roughness: 0.72,
      metalness: 0.0,
    })
  );
  const ropeMesh = new THREE.InstancedMesh(ropeSegGeo, ropeMat, ropeSegments);
  ropeMesh.castShadow = true;
  ropeMesh.frustumCulled = false;
  group.add(ropeMesh);

  // Scratch vectors/quaternions for zero-GC rope updates
  const _p0 = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _mat4 = new THREE.Matrix4();
  const _attachPos = new THREE.Vector3();

  const updateBuoyAndRope = (
    buoyPos: THREE.Vector3,
    buoyTiltX: number,
    buoyTiltZ: number,
    ropeSlack: number,
    visible: boolean
  ) => {
    buoyGroup.visible = visible;
    ropeMesh.visible = visible;
    if (!visible) return;

    buoyGroup.position.copy(buoyPos);
    buoyGroup.rotation.set(buoyTiltX, 0, buoyTiltZ);

    // Attachment point on buoy rim facing the pool edge post
    _attachPos.set(
      buoyPos.x + ringRadius + tubeRadius,
      buoyPos.y + 0.01,
      buoyPos.z
    );

    const startX = RESCUE_POST_POS.x - 0.05;
    const startY = RESCUE_POST_POS.y;
    const startZ = RESCUE_POST_POS.z;

    for (let i = 0; i < ropeSegments; i++) {
      const t0 = i / ropeSegments;
      const t1 = (i + 1) / ropeSegments;

      const sag0 = Math.sin(t0 * Math.PI) * ropeSlack;
      const sag1 = Math.sin(t1 * Math.PI) * ropeSlack;

      _p0.set(
        THREE.MathUtils.lerp(startX, _attachPos.x, t0),
        Math.max(
          -0.02,
          THREE.MathUtils.lerp(startY, _attachPos.y, t0) - sag0
        ),
        THREE.MathUtils.lerp(startZ, _attachPos.z, t0) +
          Math.sin(t0 * Math.PI * 2) * ropeSlack * 0.14
      );
      _p1.set(
        THREE.MathUtils.lerp(startX, _attachPos.x, t1),
        Math.max(
          -0.02,
          THREE.MathUtils.lerp(startY, _attachPos.y, t1) - sag1
        ),
        THREE.MathUtils.lerp(startZ, _attachPos.z, t1) +
          Math.sin(t1 * Math.PI * 2) * ropeSlack * 0.14
      );

      _mid.addVectors(_p0, _p1).multiplyScalar(0.5);
      _dir.subVectors(_p1, _p0);
      const len = Math.max(0.001, _dir.length());
      _dir.divideScalar(len);
      _quat.setFromUnitVectors(_up, _dir);
      _scale.set(1, len * 1.04, 1);
      _mat4.compose(_mid, _quat, _scale);
      ropeMesh.setMatrixAt(i, _mat4);
    }
    ropeMesh.instanceMatrix.needsUpdate = true;
  };

  // --- 3. Water Bubbles & Splash Droplets Particle System (InstancedMesh) ---
  const maxParticles = 110;
  const particleGeo = track(new THREE.IcosahedronGeometry(0.028, 1));
  const particleMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e0f7ff'),
      emissive: new THREE.Color('#7dd3fc'),
      emissiveIntensity: 0.25,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
    })
  );
  const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, maxParticles);
  particlesMesh.frustumCulled = false;
  group.add(particlesMesh);

  const particles: WaterParticle[] = [];
  for (let i = 0; i < maxParticles; i++) {
    particles.push({
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 0.5,
      isBubble: true,
    });
  }

  let emitAccumulator = 0;
  let nextSlot = 0;
  let pSeed = 9187;
  const pRand = () => {
    pSeed = (pSeed * 1664525 + 1013904223) % 4294967296;
    return pSeed / 4294967296;
  };

  const spawnParticle = (
    ox: number,
    oy: number,
    oz: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    size: number,
    isBubble: boolean
  ) => {
    const p = particles[nextSlot];
    nextSlot = (nextSlot + 1) % maxParticles;
    p.x = ox;
    p.y = oy;
    p.z = oz;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.size = size;
    p.isBubble = isBubble;
  };

  const triggerSplashBurst = (pos: THREE.Vector3) => {
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + pRand() * 0.25;
      const spd = 0.6 + pRand() * 1.1;
      spawnParticle(
        pos.x + Math.cos(ang) * 0.22,
        0.04,
        pos.z + Math.sin(ang) * 0.22,
        Math.cos(ang) * spd,
        1.1 + pRand() * 1.1,
        Math.sin(ang) * spd,
        0.65 + pRand() * 0.35,
        0.85 + pRand() * 0.8,
        false
      );
    }
  };

  const _pDummy = new THREE.Object3D();

  const updateParticles = (
    time: number,
    dt: number,
    emitOrigin: THREE.Vector3,
    intensity: number,
    underwaterSpread: boolean
  ) => {
    const clampedDt = Math.min(dt, 0.05);
    emitAccumulator += clampedDt * intensity * 38;

    while (emitAccumulator >= 1) {
      emitAccumulator -= 1;
      if (underwaterSpread) {
        // Rising underwater air bubbles from kicks & hand sculling
        const rx = (pRand() - 0.5) * 0.9;
        const rz = (pRand() - 0.5) * 0.9;
        const ry = -0.18 - pRand() * 0.85;
        spawnParticle(
          emitOrigin.x + rx,
          ry,
          emitOrigin.z + rz,
          (pRand() - 0.5) * 0.25,
          0.35 + pRand() * 0.45,
          (pRand() - 0.5) * 0.25,
          0.85 + pRand() * 0.7,
          0.45 + pRand() * 0.75,
          true
        );
      } else {
        // Surface splash droplets (distressed splashing or lively kicks)
        const ang = pRand() * Math.PI * 2;
        const rad = 0.15 + pRand() * 0.55;
        spawnParticle(
          emitOrigin.x + Math.cos(ang) * rad,
          0.02,
          emitOrigin.z + Math.sin(ang) * rad,
          Math.cos(ang) * (0.4 + pRand() * 0.75),
          0.75 + pRand() * 1.15,
          Math.sin(ang) * (0.4 + pRand() * 0.75),
          0.5 + pRand() * 0.35,
          0.55 + pRand() * 0.65,
          false
        );
      }
    }

    for (let i = 0; i < maxParticles; i++) {
      const p = particles[i];
      if (p.life > 0) {
        p.life -= clampedDt;
        if (p.isBubble) {
          p.x += (p.vx + Math.sin(time * 4 + i) * 0.08) * clampedDt;
          p.y += p.vy * clampedDt;
          p.z += (p.vz + Math.cos(time * 3.5 + i) * 0.08) * clampedDt;
          if (p.y > 0.0) p.life = 0; // Pop at surface
        } else {
          p.vy -= 4.2 * clampedDt; // Gravity
          p.x += p.vx * clampedDt;
          p.y += p.vy * clampedDt;
          p.z += p.vz * clampedDt;
          if (p.y < -0.02 && p.vy < 0) p.life = 0;
        }
      }

      if (p.life <= 0) {
        _pDummy.position.set(0, -10, 0);
        _pDummy.scale.set(0.0001, 0.0001, 0.0001);
      } else {
        const ratio = Math.max(0, p.life / p.maxLife);
        const s = p.size * Math.sin(ratio * Math.PI);
        _pDummy.position.set(p.x, p.y, p.z);
        _pDummy.scale.set(s, s, s);
      }
      _pDummy.updateMatrix();
      particlesMesh.setMatrixAt(i, _pDummy.matrix);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
  };

  // Position buoy initially resting near the deep-end rescue post
  updateBuoyAndRope(
    new THREE.Vector3(RESCUE_POST_POS.x - 0.12, DECK_Y + 0.1, RESCUE_POST_POS.z + 0.42),
    0,
    0,
    0.05,
    false
  );

  // Keep wave helper imported cleanly if needed
  void getWaveHeight;

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return {
    group,
    buoyGroup,
    buoyAnchor,
    postAnchor,
    updateBuoyAndRope,
    updateParticles,
    triggerSplashBurst,
    dispose,
  };
}
