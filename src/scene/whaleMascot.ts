import * as THREE from 'three';
import { getPoolFloorY, getWaveHeight } from './poolEnvironment';

export interface WhaleMascotHandles {
  group: THREE.Group;
  update: (time: number, turbulence: number) => void;
  dispose: () => void;
}

/**
 * Builds the friendly "Cá Voi Xanh" Blue Whale mascot buoy floating nearby in the pool.
 * Composite 12-part procedural model using LatheGeometry, ExtrudeGeometry, TubeGeometry,
 * and varied PBR roughness/metalness finishes.
 */
export function buildWhaleMascot(): WhaleMascotHandles {
  const root = new THREE.Group();
  const whaleFloat = new THREE.Group();
  root.add(whaleFloat);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseX = -4.2;
  const baseZ = -3.15;

  // Materials with distinct roughness/metalness contrast
  const whaleBlueMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0284c7'),
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    })
  );
  const bellyMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e0f2fe'),
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  const eyeDarkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#082f49'),
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
    })
  );
  const whiteGlossMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      roughness: 0.2,
      metalness: 0.05,
    })
  );
  const cheekMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fda4af'),
      roughness: 0.65,
      metalness: 0.0,
    })
  );
  const ringOrangeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f97316'),
      roughness: 0.48,
      metalness: 0.05,
    })
  );
  const spoutMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#bae6fd'),
      roughness: 0.12,
      metalness: 0.02,
      transparent: true,
      opacity: 0.82,
    })
  );
  const tetherMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cbd5e1'),
      roughness: 0.75,
      metalness: 0.1,
    })
  );

  // 1. Primary Silhouette: Sculpted Plump Whale Body (LatheGeometry rotated along X)
  const bodyProfile = [
    new THREE.Vector2(0.001, -0.58), // tail tip junction
    new THREE.Vector2(0.08, -0.44),
    new THREE.Vector2(0.17, -0.26),
    new THREE.Vector2(0.28, -0.05),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.34, 0.36),
    new THREE.Vector2(0.26, 0.49),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.001, 0.58), // rounded friendly snout
  ];
  const bodyGeo = track(new THREE.LatheGeometry(bodyProfile, 24));
  bodyGeo.rotateZ(-Math.PI / 2); // head points +X, tail points -X
  const bodyMesh = new THREE.Mesh(bodyGeo, whaleBlueMat);
  bodyMesh.scale.set(1.0, 0.92, 0.88);
  bodyMesh.position.set(0, 0.16, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  whaleFloat.add(bodyMesh);

  // 2. Cream-white Belly Underside
  const bellyGeo = track(new THREE.SphereGeometry(0.31, 20, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55));
  const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
  bellyMesh.scale.set(1.42, 0.68, 0.82);
  bellyMesh.position.set(0.1, 0.08, 0);
  whaleFloat.add(bellyMesh);

  // 3 & 4. Extruded Beveled Pectoral Fins (Left & Right)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.12, 0.06, 0.24, -0.04);
  finShape.quadraticCurveTo(0.18, -0.14, 0.02, -0.1);
  finShape.closePath();

  const finGeo = track(
    new THREE.ExtrudeGeometry(finShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    })
  );

  const rightFin = new THREE.Mesh(finGeo, whaleBlueMat);
  rightFin.position.set(0.08, 0.06, 0.26);
  rightFin.rotation.set(Math.PI * 0.42, -0.35, -0.25);
  rightFin.castShadow = true;
  whaleFloat.add(rightFin);

  const leftFin = new THREE.Mesh(finGeo, whaleBlueMat);
  leftFin.position.set(0.08, 0.06, -0.26);
  leftFin.rotation.set(-Math.PI * 0.42, 0.35, -0.25);
  leftFin.scale.z = -1;
  leftFin.castShadow = true;
  whaleFloat.add(leftFin);

  // 5. Swept Horizontal Tail Flukes
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0);
  flukeShape.quadraticCurveTo(-0.14, 0.08, -0.26, 0.28);
  flukeShape.quadraticCurveTo(-0.16, 0.24, -0.08, 0.05);
  flukeShape.lineTo(-0.04, 0);
  flukeShape.lineTo(-0.08, -0.05);
  flukeShape.quadraticCurveTo(-0.16, -0.24, -0.26, -0.28);
  flukeShape.quadraticCurveTo(-0.14, -0.08, 0, 0);

  const flukeGeo = track(
    new THREE.ExtrudeGeometry(flukeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  flukeGeo.rotateX(Math.PI / 2);
  const tailFluke = new THREE.Mesh(flukeGeo, whaleBlueMat);
  tailFluke.position.set(-0.54, 0.2, 0);
  tailFluke.rotation.z = 0.24;
  tailFluke.castShadow = true;
  whaleFloat.add(tailFluke);

  // 6 & 7. Expressive Friendly Eyes + White Specular Catchlights + Rosy Cheeks
  const eyeGeo = track(new THREE.SphereGeometry(0.042, 14, 12));
  const dotGeo = track(new THREE.SphereGeometry(0.014, 8, 8));
  const cheekGeo = track(new THREE.SphereGeometry(0.036, 12, 10));

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeDarkMat);
    eye.position.set(0.36, 0.2, side * 0.235);
    whaleFloat.add(eye);

    const catchlight = new THREE.Mesh(dotGeo, whiteGlossMat);
    catchlight.position.set(0.388, 0.218, side * 0.258);
    whaleFloat.add(catchlight);

    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.scale.set(1.2, 0.65, 0.5);
    cheek.position.set(0.3, 0.13, side * 0.255);
    whaleFloat.add(cheek);
  }

  // 8. Friendly Smile Curve
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, -0.17),
    new THREE.Vector3(0.51, 0.075, -0.08),
    new THREE.Vector3(0.545, 0.068, 0.0),
    new THREE.Vector3(0.51, 0.075, 0.08),
    new THREE.Vector3(0.42, 0.11, 0.17),
  ]);
  const smileGeo = track(new THREE.TubeGeometry(smileCurve, 18, 0.01, 8, false));
  const smileMesh = new THREE.Mesh(smileGeo, eyeDarkMat);
  whaleFloat.add(smileMesh);

  // 9. Playful Twin Water Spout Crown on Blowhole
  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(0.14, 0.45, 0);
  for (const side of [-1, 1]) {
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, 0.14, side * 0.03),
      new THREE.Vector3(0.03, 0.22, side * 0.11),
      new THREE.Vector3(0.03, 0.18, side * 0.17),
    ]);
    const sGeo = track(new THREE.TubeGeometry(spoutCurve, 12, 0.018, 8, false));
    const sMesh = new THREE.Mesh(sGeo, spoutMat);
    spoutGroup.add(sMesh);

    const dropGeo = track(new THREE.SphereGeometry(0.024, 10, 8));
    const drop = new THREE.Mesh(dropGeo, spoutMat);
    drop.position.set(0.03, 0.16, side * 0.18);
    spoutGroup.add(drop);
  }
  whaleFloat.add(spoutGroup);

  // 10. Floating Safety Collar Ring around Base (marks it unmistakably as a mascot buoy)
  const collarGeo = track(new THREE.TorusGeometry(0.39, 0.055, 12, 28));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, ringOrangeMat);
  collar.scale.set(1.25, 1.0, 0.92);
  collar.position.set(0.02, 0.01, 0);
  collar.castShadow = true;
  whaleFloat.add(collar);

  // White stripes on collar
  const stripeGeo = track(new THREE.TorusGeometry(0.39, 0.058, 10, 12, 0.35));
  stripeGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(stripeGeo, whiteGlossMat);
    stripe.scale.set(1.25, 1.0, 0.92);
    stripe.rotation.y = (i * Math.PI) / 2;
    stripe.position.set(0.02, 0.01, 0);
    whaleFloat.add(stripe);
  }

  // 11. Underwater Tether & Floor Anchor Weight (grounds the floating buoy to the pool floor)
  const floorY = getPoolFloorY(baseX);
  const tetherLen = Math.abs(floorY) - 0.05;
  const tetherGeo = track(new THREE.CylinderGeometry(0.008, 0.008, tetherLen, 8));
  const tether = new THREE.Mesh(tetherGeo, tetherMat);
  tether.position.set(baseX, floorY + tetherLen / 2, baseZ);
  root.add(tether);

  const anchorGeo = track(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 16));
  const anchorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.45 })
  );
  const anchor = new THREE.Mesh(anchorGeo, anchorMat);
  anchor.position.set(baseX, floorY + 0.04, baseZ);
  root.add(anchor);

  whaleFloat.position.set(baseX, 0, baseZ);
  whaleFloat.rotation.y = -0.35; // Gently angled toward center of pool

  const update = (time: number, turbulence: number) => {
    const wy = getWaveHeight(baseX, baseZ, time, turbulence);
    const waveTiltX =
      (getWaveHeight(baseX, baseZ + 0.3, time, turbulence) -
        getWaveHeight(baseX, baseZ - 0.3, time, turbulence)) *
      1.6;
    const waveTiltZ =
      (getWaveHeight(baseX - 0.3, baseZ, time, turbulence) -
        getWaveHeight(baseX + 0.3, baseZ, time, turbulence)) *
      1.6;

    whaleFloat.position.set(
      baseX + Math.sin(time * 0.65) * 0.08,
      wy - 0.015 + Math.sin(time * 1.9) * 0.018,
      baseZ + Math.cos(time * 0.55) * 0.06
    );
    whaleFloat.rotation.set(
      waveTiltX + Math.sin(time * 1.4) * 0.05,
      -0.38 + Math.sin(time * 0.45) * 0.16,
      waveTiltZ + Math.cos(time * 1.6) * 0.05
    );

    // Subtle playful spout bounce
    const sScale = 0.92 + Math.sin(time * 3.4) * 0.12;
    spoutGroup.scale.set(1, sScale, 1);

    // Gently wag tail fluke
    tailFluke.rotation.z = 0.24 + Math.sin(time * 2.2) * 0.12;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { group: root, update, dispose };
}
