import * as THREE from 'three';
import { AnchorKey, RescuePhase, SkillMode } from '../types';
import { getWaveHeight } from './poolEnvironment';

export interface SwimmerRig {
  root: THREE.Group;
  posture: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  anchors: Record<Exclude<AnchorKey, 'buoy' | 'rescuePost'>, THREE.Object3D>;
  motionGuides: {
    group: THREE.Group;
    treadHandGuides: THREE.Group;
    treadLegGuides: THREE.Group;
    floatArmGuides: THREE.Group;
    materials: THREE.MeshBasicMaterial[];
  };
  update: (params: {
    mode: SkillMode;
    rescuePhase: RescuePhase;
    rescueProgress: number;
    swimmerWorldX: number;
    time: number;
    dt: number;
    turbulence: number;
    showMotionGuides: boolean;
  }) => void;
  dispose: () => void;
}

/**
 * Builds the articulated 3D human swimmer character (height ~1.64m)
 * wearing Cá Voi Xanh sporty aquatic rashguard, swim cap, and glossy goggles.
 * Local rest frame: +Y Up, +Z Forward (face), +X Left, -X Right.
 */
export function buildSwimmer(): SwimmerRig {
  const root = new THREE.Group();
  const posture = new THREE.Group();
  root.add(posture);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // PBR Materials with realistic roughness/metalness & strong visual contrast against aqua water
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dfa37c'),
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const rashguardBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c3b6e'),
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const rashguardAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f97316'), // High-visibility safety orange sleeves & chest stripe
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  const shortsNavyMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0b1f3a'),
      roughness: 0.76,
      metalness: 0.03,
    })
  );
  const capMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ea580c'), // High-visibility swim cap for clear head-tilt inspection
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.35,
    })
  );
  const goggleFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f8fafc'),
      roughness: 0.35,
      metalness: 0.1,
    })
  );
  const goggleLensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0c4a6e'),
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const darkFeatureMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1e293b'),
      roughness: 0.4,
      metalness: 0.05,
    })
  );
  const lipMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c97e6d'),
      roughness: 0.55,
      metalness: 0.0,
    })
  );

  // --- PELVIS & HIPS ---
  const pelvis = new THREE.Group();
  posture.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.115, 0.08, 8, 16)),
    shortsNavyMat
  );
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(1, 1, 0.78);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // --- TORSO (Sculpted athletic torso with rashguard color blocking) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.125, 0.02),
    new THREE.Vector2(0.132, 0.14),
    new THREE.Vector2(0.155, 0.28),
    new THREE.Vector2(0.168, 0.38),
    new THREE.Vector2(0.13, 0.43),
    new THREE.Vector2(0.06, 0.45),
    new THREE.Vector2(0.001, 0.455),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoProfile, 20));
  const torsoMesh = new THREE.Mesh(torsoGeo, rashguardBlueMat);
  torsoMesh.scale.set(1.08, 1.0, 0.72);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Sporty cyan chest stripe & shoulder yoke
  const stripeGeo = track(new THREE.CylinderGeometry(0.156, 0.146, 0.085, 20));
  const stripeMesh = new THREE.Mesh(stripeGeo, rashguardAccentMat);
  stripeMesh.scale.set(1.09, 1.0, 0.74);
  stripeMesh.position.set(0, 0.29, 0);
  torso.add(stripeMesh);

  // Collar band
  const collarGeo = track(new THREE.TorusGeometry(0.062, 0.014, 8, 18));
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, rashguardAccentMat);
  collarMesh.position.set(0, 0.44, 0);
  torso.add(collarMesh);

  // --- NECK & HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.44, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 14)),
    skinMat
  );
  neckMesh.position.set(0, 0.045, 0);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.15, 0.01);
  neck.add(head);

  // Sculpted head cranium + jaw
  const headMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.106, 20, 18)),
    skinMat
  );
  headMesh.scale.set(0.92, 1.08, 0.98);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Silicone Swim Cap (covers top & back of head)
  const capMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.111, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    capMat
  );
  capMesh.scale.set(0.93, 1.06, 1.0);
  capMesh.position.set(0, 0.01, -0.012);
  capMesh.rotation.x = -0.22;
  capMesh.castShadow = true;
  head.add(capMesh);

  // Cyan stripe along swim cap rim
  const capRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.104, 0.01, 8, 24)),
    rashguardAccentMat
  );
  capRim.scale.set(0.94, 1.0, 1.02);
  capRim.rotation.x = Math.PI / 2 - 0.22;
  capRim.position.set(0, 0.036, -0.008);
  head.add(capRim);

  // Ears (helps learners verify ear submersion in Back Floating!)
  const earGeo = track(new THREE.SphereGeometry(0.022, 10, 8));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 1.1, 0.85);
    ear.position.set(side * 0.098, -0.008, -0.006);
    head.add(ear);
  }

  // Swimming Goggles (twin glossy lenses + bridge + silicone strap)
  const lensGeo = track(new THREE.CapsuleGeometry(0.021, 0.016, 6, 12));
  lensGeo.rotateZ(Math.PI / 2);
  const rimGeo = track(new THREE.TorusGeometry(0.024, 0.0055, 8, 16));
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(lensGeo, goggleLensMat);
    lens.position.set(side * 0.038, 0.018, 0.092);
    lens.rotation.y = side * 0.22;
    head.add(lens);

    const rim = new THREE.Mesh(rimGeo, goggleFrameMat);
    rim.scale.set(1.18, 0.88, 1.0);
    rim.position.set(side * 0.038, 0.018, 0.094);
    rim.rotation.y = side * 0.22;
    head.add(rim);
  }
  // Goggle nose bridge & strap
  const bridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.024, 0.009, 0.012)),
    goggleFrameMat
  );
  bridge.position.set(0, 0.019, 0.102);
  head.add(bridge);

  const strap = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.101, 0.008, 6, 24)),
    goggleFrameMat
  );
  strap.rotation.x = Math.PI / 2;
  strap.scale.set(0.95, 1.02, 1.0);
  strap.position.set(0, 0.018, -0.004);
  head.add(strap);

  // Subtle nose & mouth for clear airway visibility
  const nose = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.014, 0.032, 8)),
    skinMat
  );
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.012, 0.105);
  head.add(nose);

  const mouth = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.0075, 0.028, 4, 8)),
    lipMat
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.048, 0.094);
  head.add(mouth);

  // Eyebrows above goggles
  const browGeo = track(new THREE.BoxGeometry(0.032, 0.006, 0.008));
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(browGeo, darkFeatureMat);
    brow.position.set(side * 0.038, 0.046, 0.094);
    brow.rotation.z = -side * 0.08;
    head.add(brow);
  }

  // --- HELPER: ARTICULATED ARMS ---
  const buildArm = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.2, 0.38, 0);
    torso.add(shoulder);

    // Rounded deltoid cap (short rashguard sleeve)
    const deltoid = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 14, 12)),
      rashguardAccentMat
    );
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const sleeve = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.048, 0.043, 0.13, 14)),
      rashguardAccentMat
    );
    sleeve.position.set(0, -0.065, 0);
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    // Lower upper-arm skin
    const upperArm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.042, 0.036, 0.16, 14)),
      skinMat
    );
    upperArm.position.set(0, -0.19, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.275, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.036, 12, 10)),
      skinMat
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.035, 0.027, 0.24, 14)),
      skinMat
    );
    forearm.position.set(0, -0.12, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Wrist & Sculpted Paddle Hand (clearly shows sculling palm pitch!)
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.245, 0);
    elbow.add(wrist);

    const palm = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.024, 0.125, 0.072)),
      skinMat
    );
    palm.position.set(0, -0.062, 0.004);
    palm.castShadow = true;
    wrist.add(palm);

    // Rounded fingertips cap
    const tips = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.012, 0.046, 4, 8)),
      skinMat
    );
    tips.rotation.x = Math.PI / 2;
    tips.position.set(0, -0.125, 0.004);
    wrist.add(tips);

    // Thumb on front (+Z) edge
    const thumb = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.01, 0.038, 4, 8)),
      skinMat
    );
    thumb.position.set(0, -0.04, 0.044);
    thumb.rotation.x = 0.55;
    wrist.add(thumb);

    return { shoulder, elbow, wrist };
  };

  const leftArm = buildArm(true);
  const rightArm = buildArm(false);

  // --- HELPER: ARTICULATED LEGS ---
  const buildLeg = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    pelvis.add(hip);

    // Swim shorts thigh sleeve
    const shortLeg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.074, 0.065, 0.18, 16)),
      shortsNavyMat
    );
    shortLeg.position.set(0, -0.08, 0);
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    // Lower thigh skin
    const thigh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.049, 0.22, 14)),
      skinMat
    );
    thigh.position.set(0, -0.27, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.048, 12, 10)),
      skinMat
    );
    knee.add(kneeCap);

    // Calf / Shin
    const shin = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.047, 0.032, 0.36, 14)),
      skinMat
    );
    shin.position.set(0, -0.18, 0);
    shin.castShadow = true;
    knee.add(shin);

    // Ankle & Sculpted Foot
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.37, 0);
    knee.add(ankle);

    const foot = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.068, 0.04, 0.185)),
      skinMat
    );
    foot.position.set(0, -0.025, 0.052);
    foot.castShadow = true;
    ankle.add(foot);

    const toeCap = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.02, 0.036, 4, 8)),
      skinMat
    );
    toeCap.rotation.z = Math.PI / 2;
    toeCap.position.set(0, -0.028, 0.145);
    ankle.add(toeCap);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(true);
  const rightLeg = buildLeg(false);

  // --- 3D HOTSPOT TRACKING ANCHORS ---
  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.17, 0.08);
  head.add(headAnchor);

  const torsoAnchor = new THREE.Object3D();
  torsoAnchor.position.set(0, 0.24, 0.16);
  torso.add(torsoAnchor);

  const rightHandAnchor = new THREE.Object3D();
  rightHandAnchor.position.set(0, -0.1, 0);
  rightArm.wrist.add(rightHandAnchor);

  const leftHandAnchor = new THREE.Object3D();
  leftHandAnchor.position.set(0, -0.1, 0);
  leftArm.wrist.add(leftHandAnchor);

  const feetAnchor = new THREE.Object3D();
  feetAnchor.position.set(0, -0.05, 0.1);
  rightLeg.ankle.add(feetAnchor);

  // --- UNDERWATER MOTION-GUIDE VISUALIZERS (Figure-8 sculling & Eggbeater kick paths) ---
  const guideGroup = new THREE.Group();
  root.add(guideGroup);

  const guideHandMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );
  const guideLegMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#22d3ee'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );

  // Figure-8 horizontal sculling trajectories (left & right hand paths for Treading Water)
  const treadHandGuides = new THREE.Group();
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const gx = side * (0.42 + Math.sin(a) * 0.19);
      const gz = 0.24 + Math.sin(a * 2) * 0.07;
      const gy = -0.34 + Math.cos(a) * 0.035;
      pts.push(new THREE.Vector3(gx, gy, gz));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 40, 0.011, 6, true)),
      guideHandMat
    );
    treadHandGuides.add(tube);
  }
  guideGroup.add(treadHandGuides);

  // Circular eggbeater kick guides below hips
  const treadLegGuides = new THREE.Group();
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.19, 0.011, 8, 28)),
      guideLegMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(side * 0.23, -1.06, 0.04);
    treadLegGuides.add(ring);
  }
  guideGroup.add(treadLegGuides);

  // Back-float horizontal hand sculling guides
  const floatArmGuides = new THREE.Group();
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const gx = -0.14 + Math.sin(a) * 0.14;
      const gz = side * (0.64 + Math.cos(a) * 0.09);
      const gy = -0.14 + Math.sin(a * 2) * 0.025;
      pts.push(new THREE.Vector3(gx, gy, gz));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 32, 0.01, 6, true)),
      guideHandMat
    );
    floatArmGuides.add(tube);
  }
  guideGroup.add(floatArmGuides);

  // Smooth damping helper for pose transitions
  const damp = (curr: number, target: number, lambda: number, dt: number) =>
    THREE.MathUtils.damp(curr, target, lambda, Math.min(dt, 0.08));

  const dampRot = (
    obj: THREE.Object3D,
    tx: number,
    ty: number,
    tz: number,
    lambda: number,
    dt: number
  ) => {
    obj.rotation.x = damp(obj.rotation.x, tx, lambda, dt);
    obj.rotation.y = damp(obj.rotation.y, ty, lambda, dt);
    obj.rotation.z = damp(obj.rotation.z, tz, lambda, dt);
  };

  let currentGuideAlpha = 0;

  const update: SwimmerRig['update'] = ({
    mode,
    rescuePhase,
    rescueProgress,
    swimmerWorldX,
    time,
    dt,
    turbulence,
    showMotionGuides,
  }) => {
    const k = 9.0; // smooth transition stiffness

    if (mode === 'back-float') {
      // --- MODE 1: BACK FLOATING (Nổi ngửa) ---
      const targetX = -1.0;
      const targetZ = 0.0;
      const waveY = getWaveHeight(targetX, targetZ, time, turbulence);
      const breath = Math.sin(time * 1.45); // Calm slow breathing cycle

      root.position.x = damp(root.position.x, targetX, k, dt);
      root.position.z = damp(root.position.z, targetZ, k, dt);
      root.position.y = damp(
        root.position.y,
        waveY - 0.055 + breath * 0.018,
        k,
        dt
      );
      root.rotation.y = damp(root.rotation.y, Math.PI / 2, k, dt);

      // Lie flat supine: face up (+Y), head toward -X, subtle buoyant tilt keeping chest & head high
      dampRot(
        posture,
        -Math.PI / 2 + 0.08 + Math.sin(time * 1.1) * 0.025,
        0,
        Math.sin(time * 0.9) * 0.035,
        k,
        dt
      );

      // Gentle buoyant chest arch
      dampRot(torso, -0.08 - breath * 0.025, 0, 0, k, dt);

      // Head tilted BACK (chin up, ears submerged, nose/mouth clearly above water!)
      dampRot(neck, -0.14, 0, 0, k, dt);
      dampRot(head, -0.26 + breath * 0.02, 0, 0, k, dt);

      // Arms spread wide (~68 deg) slightly below surface performing gentle horizontal sculling
      const scull = Math.sin(time * 2.6);
      const scullCos = Math.cos(time * 2.6);
      dampRot(
        leftArm.shoulder,
        0.18 + scull * 0.07,
        0.08,
        1.18 + scullCos * 0.12,
        k,
        dt
      );
      dampRot(leftArm.elbow, -0.24 - scullCos * 0.08, 0, 0, k, dt);
      dampRot(leftArm.wrist, 0, scull * 0.48, 0.12, k, dt);

      dampRot(
        rightArm.shoulder,
        0.18 - scull * 0.07,
        -0.08,
        -1.18 - scullCos * 0.12,
        k,
        dt
      );
      dampRot(rightArm.elbow, -0.24 + scullCos * 0.08, 0, 0, k, dt);
      dampRot(rightArm.wrist, 0, -scull * 0.48, -0.12, k, dt);

      // Legs relaxed, slightly spread, gentle slow balance flutter kicks
      const kick = Math.sin(time * 3.1);
      dampRot(leftLeg.hip, 0.06 + kick * 0.11, 0, 0.18, k, dt);
      dampRot(leftLeg.knee, 0.16 + Math.max(0, -kick) * 0.16, 0, 0, k, dt);
      dampRot(leftLeg.ankle, 0.35 + kick * 0.12, 0, 0, k, dt);

      dampRot(rightLeg.hip, 0.06 - kick * 0.11, 0, -0.18, k, dt);
      dampRot(rightLeg.knee, 0.16 + Math.max(0, kick) * 0.16, 0, 0, k, dt);
      dampRot(rightLeg.ankle, 0.35 - kick * 0.12, 0, 0, k, dt);
    } else if (mode === 'tread-water') {
      // --- MODE 2: TREADING WATER (Đứng nước) ---
      const targetX = 3.2;
      const targetZ = 0.0;
      const waveY = getWaveHeight(targetX, targetZ, time, turbulence);
      const treadCycle = time * 3.8; // Rhythmic sustainable tempo
      const bob = Math.sin(treadCycle * 2) * 0.028;

      root.position.x = damp(root.position.x, targetX, k, dt);
      root.position.z = damp(root.position.z, targetZ, k, dt);
      // Pelvis at -0.52 puts chin at +0.02, mouth at +0.07, goggles at +0.16 above water!
      root.position.y = damp(root.position.y, waveY - 0.51 + bob, k, dt);
      root.rotation.y = damp(root.rotation.y, -0.22, k, dt);

      // Upright posture with natural slight forward tilt (~10 deg)
      dampRot(
        posture,
        0.16 + Math.sin(treadCycle) * 0.025,
        Math.sin(treadCycle) * 0.04,
        Math.cos(treadCycle) * 0.025,
        k,
        dt
      );
      dampRot(torso, 0.04, 0, 0, k, dt);

      // Head level & chin clearly above water
      dampRot(neck, -0.12, 0, 0, k, dt);
      dampRot(head, -0.08 + Math.sin(treadCycle * 0.5) * 0.03, 0, 0, k, dt);

      // Authentic horizontal figure-eight hand sculling underwater at chest depth
      const sweep = Math.sin(treadCycle);
      const fig8 = Math.sin(treadCycle * 2);
      const pitch = Math.cos(treadCycle);

      // Left arm sculls out-and-in synchronously with mirrored right arm
      dampRot(
        leftArm.shoulder,
        -0.55 + fig8 * 0.14,
        0.35 + sweep * 0.35,
        0.72 + sweep * 0.28,
        k,
        dt
      );
      dampRot(leftArm.elbow, -0.92 - sweep * 0.22, 0, 0, k, dt);
      // Palm pitches ±45° to push water downward during both in-sweep and out-sweep!
      dampRot(leftArm.wrist, 0.2, pitch * 0.72, 0.15, k, dt);

      dampRot(
        rightArm.shoulder,
        -0.55 + fig8 * 0.14,
        -0.35 - sweep * 0.35,
        -0.72 - sweep * 0.28,
        k,
        dt
      );
      dampRot(rightArm.elbow, -0.92 - sweep * 0.22, 0, 0, k, dt);
      dampRot(rightArm.wrist, 0.2, -pitch * 0.72, -0.15, k, dt);

      // Alternating Eggbeater / Breaststroke kicks underwater (phase offset by PI)
      const leftPhase = treadCycle;
      const rightPhase = treadCycle + Math.PI;

      // Left leg eggbeater circular sweep
      dampRot(
        leftLeg.hip,
        -0.48 + Math.sin(leftPhase) * 0.34,
        Math.cos(leftPhase) * 0.26,
        0.36 + Math.cos(leftPhase) * 0.22,
        k,
        dt
      );
      dampRot(
        leftLeg.knee,
        0.82 + Math.cos(leftPhase) * 0.44,
        0,
        0,
        k,
        dt
      );
      dampRot(
        leftLeg.ankle,
        -0.2 + Math.sin(leftPhase) * 0.38,
        0,
        Math.cos(leftPhase) * 0.2,
        k,
        dt
      );

      // Right leg eggbeater circular sweep (opposite phase for continuous lift)
      dampRot(
        rightLeg.hip,
        -0.48 + Math.sin(rightPhase) * 0.34,
        -Math.cos(rightPhase) * 0.26,
        -0.36 - Math.cos(rightPhase) * 0.22,
        k,
        dt
      );
      dampRot(
        rightLeg.knee,
        0.82 + Math.cos(rightPhase) * 0.44,
        0,
        0,
        k,
        dt
      );
      dampRot(
        rightLeg.ankle,
        -0.2 + Math.sin(rightPhase) * 0.38,
        0,
        -Math.cos(rightPhase) * 0.2,
        k,
        dt
      );
    } else {
      // --- MODE 3: INDIRECT RESCUE (Cứu hộ gián tiếp) ---
      const targetX = swimmerWorldX;
      const targetZ = 0.0;
      const waveY = getWaveHeight(targetX, targetZ, time, turbulence);

      root.position.x = damp(root.position.x, targetX, k, dt);
      root.position.z = damp(root.position.z, targetZ, k, dt);
      // Face +X toward the deep-end rescue edge & ladder
      root.rotation.y = damp(root.rotation.y, Math.PI / 2, k, dt);

      if (
        rescuePhase === 'idle' ||
        rescuePhase === 'throwing' ||
        rescuePhase === 'missed'
      ) {
        // Distressed swimmer: Instinctive Drowning Response (upright, arms slapping water, bobbing low)
        const panic = time * 8.2;
        const bobLow = Math.sin(panic * 0.65) * 0.085;
        root.position.y = damp(root.position.y, waveY - 0.56 + bobLow, k, dt);

        dampRot(
          posture,
          0.08 + Math.sin(panic * 0.7) * 0.08,
          Math.sin(panic * 0.5) * 0.08,
          Math.cos(panic * 0.8) * 0.09,
          k,
          dt
        );
        dampRot(torso, 0.05, 0, 0, k, dt);
        // Head tilted back gasping for air near surface
        dampRot(neck, -0.22, 0, 0, k, dt);
        dampRot(head, -0.28 + Math.sin(panic * 0.65) * 0.1, 0, 0, k, dt);

        // Frantic lateral downward pressing / splashing arms
        const slapL = Math.sin(panic);
        const slapR = Math.sin(panic + 2.3);
        dampRot(leftArm.shoulder, -0.75 + slapL * 0.38, 0.15, 0.95 + slapL * 0.36, 14, dt);
        dampRot(leftArm.elbow, -0.45 - Math.abs(slapL) * 0.3, 0, 0, 14, dt);
        dampRot(leftArm.wrist, 0.25, 0, 0, 14, dt);

        dampRot(rightArm.shoulder, -0.75 + slapR * 0.38, -0.15, -0.95 - slapR * 0.36, 14, dt);
        dampRot(rightArm.elbow, -0.45 - Math.abs(slapR) * 0.3, 0, 0, 14, dt);
        dampRot(rightArm.wrist, 0.25, 0, 0, 14, dt);

        // Rapid uncoordinated bicycling kicks
        const kickL = Math.sin(panic * 1.15);
        dampRot(leftLeg.hip, -0.35 + kickL * 0.42, 0, 0.16, 14, dt);
        dampRot(leftLeg.knee, 0.65 - kickL * 0.4, 0, 0, 14, dt);
        dampRot(leftLeg.ankle, 0.25, 0, 0, 14, dt);

        dampRot(rightLeg.hip, -0.35 - kickL * 0.42, 0, -0.16, 14, dt);
        dampRot(rightLeg.knee, 0.65 + kickL * 0.4, 0, 0, 14, dt);
        dampRot(rightLeg.ankle, 0.25, 0, 0, 14, dt);
      } else if (rescuePhase === 'grabbing') {
        // Reaching forward to hold securely onto the landed life buoy
        const calmBob = Math.sin(time * 2.5) * 0.025;
        root.position.y = damp(root.position.y, waveY - 0.45 + calmBob, k, dt);
        dampRot(posture, 0.48, 0, 0, k, dt);
        dampRot(torso, 0.08, 0, 0, k, dt);
        dampRot(neck, -0.25, 0, 0, k, dt);
        dampRot(head, -0.26, 0, 0, k, dt);

        // Both arms reaching straight forward around the buoy
        dampRot(leftArm.shoulder, -1.55, -0.15, 0.14, k, dt);
        dampRot(leftArm.elbow, -0.42, 0, 0, k, dt);
        dampRot(leftArm.wrist, 0.1, 0, 0, k, dt);

        dampRot(rightArm.shoulder, -1.55, 0.15, -0.14, k, dt);
        dampRot(rightArm.elbow, -0.42, 0, 0, k, dt);
        dampRot(rightArm.wrist, 0.1, 0, 0, k, dt);

        // Gentle calming flutter kicks
        const kick = Math.sin(time * 4.2);
        dampRot(leftLeg.hip, -0.1 + kick * 0.18, 0, 0.1, k, dt);
        dampRot(leftLeg.knee, 0.35 + Math.max(0, -kick) * 0.22, 0, 0, k, dt);
        dampRot(leftLeg.ankle, 0.35, 0, 0, k, dt);

        dampRot(rightLeg.hip, -0.1 - kick * 0.18, 0, -0.1, k, dt);
        dampRot(rightLeg.knee, 0.35 + Math.max(0, kick) * 0.22, 0, 0, k, dt);
        dampRot(rightLeg.ankle, 0.35, 0, 0, k, dt);
      } else if (rescuePhase === 'pulling') {
        // Streamlined glide being towed steadily by buoy toward pool edge
        const glideBob = Math.sin(time * 3.0) * 0.02;
        root.position.y = damp(root.position.y, waveY - 0.34 + glideBob, k, dt);
        dampRot(posture, 0.96, 0, 0, k, dt);
        dampRot(torso, -0.06, 0, 0, k, dt);
        // Head lifted up clearly above water watching pool edge ahead
        dampRot(neck, -0.42, 0, 0, k, dt);
        dampRot(head, -0.46, 0, 0, k, dt);

        // Arms extended securely hooking over the buoy ring
        dampRot(leftArm.shoulder, -2.05, -0.16, 0.12, k, dt);
        dampRot(leftArm.elbow, -0.58, 0, 0, k, dt);
        dampRot(leftArm.wrist, 0.15, 0, 0, k, dt);

        dampRot(rightArm.shoulder, -2.05, 0.16, -0.12, k, dt);
        dampRot(rightArm.elbow, -0.58, 0, 0, k, dt);
        dampRot(rightArm.wrist, 0.15, 0, 0, k, dt);

        // Legs streamlined trailing behind with gentle steady flutter
        const kick = Math.sin(time * 4.8);
        dampRot(leftLeg.hip, 0.1 + kick * 0.14, 0, 0.08, k, dt);
        dampRot(leftLeg.knee, 0.18 + Math.max(0, -kick) * 0.15, 0, 0, k, dt);
        dampRot(leftLeg.ankle, 0.45, 0, 0, k, dt);

        dampRot(rightLeg.hip, 0.1 - kick * 0.14, 0, -0.08, k, dt);
        dampRot(rightLeg.knee, 0.18 + Math.max(0, kick) * 0.15, 0, 0, k, dt);
        dampRot(rightLeg.ankle, 0.45, 0, 0, k, dt);
      } else {
        // Rescued! Safely holding onto pool edge beside deep-end ladder
        const breath = Math.sin(time * 1.8) * 0.015;
        root.position.y = damp(root.position.y, waveY - 0.44 + breath, k, dt);
        dampRot(posture, 0.12, 0, 0, k, dt);
        dampRot(torso, 0.04, 0, 0, k, dt);
        dampRot(neck, -0.06, 0, 0, k, dt);
        dampRot(head, -0.05 + breath * 0.5, 0, 0, k, dt);

        // Hands resting safely up on the pool coping edge
        dampRot(leftArm.shoulder, -1.95, 0.1, 0.22, k, dt);
        dampRot(leftArm.elbow, -0.75, 0, 0, k, dt);
        dampRot(leftArm.wrist, 0.25, 0, 0, k, dt);

        dampRot(rightArm.shoulder, -1.95, -0.1, -0.22, k, dt);
        dampRot(rightArm.elbow, -0.75, 0, 0, k, dt);
        dampRot(rightArm.wrist, 0.25, 0, 0, k, dt);

        // Legs resting calmly below
        const gentle = Math.sin(time * 1.5);
        dampRot(leftLeg.hip, -0.05 + gentle * 0.05, 0, 0.1, k, dt);
        dampRot(leftLeg.knee, 0.22, 0, 0, k, dt);
        dampRot(leftLeg.ankle, 0.15, 0, 0, k, dt);

        dampRot(rightLeg.hip, -0.05 - gentle * 0.05, 0, -0.1, k, dt);
        dampRot(rightLeg.knee, 0.22, 0, 0, k, dt);
        dampRot(rightLeg.ankle, 0.15, 0, 0, k, dt);
      }
      void rescueProgress;
    }

    // Smoothly fade underwater motion-guide ribbons when Underwater Visibility is enabled
    const targetGuideAlpha = showMotionGuides && mode !== 'indirect-rescue' ? 0.55 : 0.0;
    currentGuideAlpha = damp(currentGuideAlpha, targetGuideAlpha, 7.0, dt);

    guideGroup.visible = currentGuideAlpha > 0.01;
    treadHandGuides.visible = mode === 'tread-water';
    treadLegGuides.visible = mode === 'tread-water';
    floatArmGuides.visible = mode === 'back-float';

    guideHandMat.opacity = currentGuideAlpha;
    guideLegMat.opacity = currentGuideAlpha * 0.85;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return {
    root,
    posture,
    pelvis,
    torso,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    anchors: {
      head: headAnchor,
      torso: torsoAnchor,
      rightHand: rightHandAnchor,
      leftHand: leftHandAnchor,
      feet: feetAnchor,
    },
    motionGuides: {
      group: guideGroup,
      treadHandGuides,
      treadLegGuides,
      floatArmGuides,
      materials: [guideHandMat, guideLegMat],
    },
    update,
    dispose,
  };
}
