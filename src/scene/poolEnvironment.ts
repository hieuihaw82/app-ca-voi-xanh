import * as THREE from 'three';
import {
  createDeckTileTexture,
  createDepthMarkerTexture,
  createPoolBannerTexture,
  createPoolTileTextures,
  createWoodSlatTexture,
} from './textures';

export const POOL_LENGTH = 16; // X: -8 to +8
export const POOL_WIDTH = 9; // Z: -4.5 to +4.5
export const HALF_L = POOL_LENGTH / 2; // 8
export const HALF_W = POOL_WIDTH / 2; // 4.5
export const DECK_Y = 0.24; // Pool deck height above water (water is at y = 0)
export const RESCUE_POST_POS = new THREE.Vector3(8.22, DECK_Y + 0.52, 0.0);

/**
 * Exact pool floor Y depth at a given X coordinate:
 * Shallow zone: x in [-8, -2] => y = -0.65m
 * Slope zone:   x in [-2, +2] => linear -0.65m to -2.0m
 * Deep zone:    x in [+2, +8] => y = -2.0m
 */
export function getPoolFloorY(x: number): number {
  if (x <= -2) return -0.65;
  if (x >= 2) return -2.0;
  const t = (x + 2) / 4;
  return THREE.MathUtils.lerp(-0.65, -2.0, t);
}

/**
 * Analytical water wave height matching the water vertex shader
 */
export function getWaveHeight(
  x: number,
  z: number,
  time: number,
  turbulence: number
): number {
  const amp = 0.014 + turbulence * 0.068;
  const w1 = Math.sin(x * 0.85 + time * 1.9) * Math.cos(z * 0.72 + time * 1.35);
  const w2 = Math.sin((x * 0.55 - z * 0.95) * 1.35 + time * 2.45) * 0.55;
  const w3 = Math.cos(x * 1.9 + z * 1.4 - time * 3.1) * 0.28;
  return (w1 + w2 + w3) * amp;
}

export interface PoolEnvironmentHandles {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterMaterial: THREE.MeshPhysicalMaterial;
  laneFloatsMesh: THREE.InstancedMesh;
  laneFloatBasePositions: { x: number; z: number }[];
  update: (
    time: number,
    turbulence: number,
    underwaterVisibility: boolean,
    cameraY: number
  ) => void;
  dispose: () => void;
}

export function buildPoolEnvironment(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): PoolEnvironmentHandles {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared shader uniforms for animated underwater caustics & water surface
  const causticUniforms = {
    uTime: { value: 0 },
    uTurbulence: { value: 0.28 },
    uVisibilityBoost: { value: 0.0 },
  };

  const waterUniforms = {
    uTime: { value: 0 },
    uTurbulence: { value: 0.28 },
    uUnderwaterVis: { value: 0.0 },
  };

  // 1. Procedural Textures
  const tileTextures = createPoolTileTextures(maxAnisotropy);
  track(tileTextures.map);
  track(tileTextures.roughnessMap);

  const deckTex = track(createDeckTileTexture(maxAnisotropy));
  const woodTex = track(createWoodSlatTexture(maxAnisotropy));
  const bannerTex = track(createPoolBannerTexture(maxAnisotropy));

  // Helper to attach animated underwater light caustics to tiled pool basin materials
  const applyUnderwaterCaustics = (mat: THREE.MeshStandardMaterial) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = causticUniforms.uTime;
      shader.uniforms.uTurbulence = causticUniforms.uTurbulence;
      shader.uniforms.uVisibilityBoost = causticUniforms.uVisibilityBoost;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vPoolWorldPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vPoolWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uTurbulence;
          uniform float uVisibilityBoost;
          varying vec3 vPoolWorldPos;

          float causticPattern(vec2 uv, float t) {
            vec2 p = uv * 1.45;
            float c1 = sin(p.x * 2.1 + t * 1.3 + sin(p.y * 1.8 - t * 0.9));
            float c2 = cos(p.y * 2.4 - t * 1.1 + sin(p.x * 2.0 + t * 1.2));
            float c3 = sin((p.x + p.y) * 1.9 + t * 1.6);
            float ridge = 1.0 - abs(c1 + c2 * 0.75 + c3 * 0.45) * 0.45;
            return pow(clamp(ridge, 0.0, 1.0), 3.2);
          }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (vPoolWorldPos.y < 0.03) {
            float depthFade = smoothstep(-2.4, -0.05, vPoolWorldPos.y);
            float subMask = smoothstep(0.03, -0.06, vPoolWorldPos.y);
            vec2 cUv = vPoolWorldPos.xz + vec2(vPoolWorldPos.y * 0.35);
            float cA = causticPattern(cUv, uTime * (0.9 + uTurbulence * 0.8));
            float cB = causticPattern(cUv * 1.37 + vec2(3.1, -1.7), -uTime * (0.75 + uTurbulence * 0.65));
            float caustics = (cA * 0.65 + cB * 0.55) * subMask * (0.45 + 0.55 * depthFade);
            float intensity = (0.38 + uTurbulence * 0.25 + uVisibilityBoost * 0.28);
            totalEmissiveRadiance += vec3(0.28, 0.82, 0.98) * caustics * intensity;
          }`
        );
    };
  };

  // Pool interior tile materials (cloning textures so UV repeats fit each surface cleanly)
  const createBasinMaterial = (repeatX: number, repeatY: number) => {
    const map = track(tileTextures.map.clone());
    map.needsUpdate = true;
    map.repeat.set(repeatX, repeatY);

    const roughMap = track(tileTextures.roughnessMap.clone());
    roughMap.needsUpdate = true;
    roughMap.repeat.set(repeatX, repeatY);

    const mat = track(
      new THREE.MeshStandardMaterial({
        map,
        roughnessMap: roughMap,
        roughness: 0.32,
        metalness: 0.04,
      })
    );
    applyUnderwaterCaustics(mat);
    return mat;
  };

  // 2. Sloped Pool Floor (Custom BufferGeometry matching exact getPoolFloorY)
  const floorMat = createBasinMaterial(10, 6);
  const floorGeo = track(new THREE.PlaneGeometry(POOL_LENGTH, POOL_WIDTH, 32, 8));
  floorGeo.rotateX(-Math.PI / 2);
  const fPos = floorGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    fPos.setY(i, getPoolFloorY(x));
  }
  floorGeo.computeVertexNormals();
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Dark Navy Competition Lane Floor Lines (3 lanes centered at Z = -3.35, 0, +3.35)
  const laneLineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0c3c68,
      roughness: 0.35,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  applyUnderwaterCaustics(laneLineMat);

  const laneCentersZ = [-3.3, 0.0, 3.3];
  for (const lz of laneCentersZ) {
    const stripGeo = track(new THREE.PlaneGeometry(POOL_LENGTH - 2.6, 0.24, 32, 1));
    stripGeo.rotateX(-Math.PI / 2);
    const sPos = stripGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      sPos.setY(i, getPoolFloorY(sPos.getX(i)) + 0.008);
    }
    stripGeo.computeVertexNormals();
    const strip = new THREE.Mesh(stripGeo, laneLineMat);
    strip.position.z = lz;
    group.add(strip);

    // T-bars at both ends of each lane
    for (const endX of [-HALF_L + 1.35, HALF_L - 1.35]) {
      const tBarGeo = track(new THREE.PlaneGeometry(0.24, 0.92));
      tBarGeo.rotateX(-Math.PI / 2);
      const tBar = new THREE.Mesh(tBarGeo, laneLineMat);
      tBar.position.set(endX, getPoolFloorY(endX) + 0.009, lz);
      group.add(tBar);
    }
  }

  // Safety warning stripe along the floor slope transition (x = -2 and x = +2)
  const warnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  const slopeWarnGeo = track(new THREE.PlaneGeometry(0.18, POOL_WIDTH - 0.1));
  slopeWarnGeo.rotateX(-Math.PI / 2);
  const slopeWarn = new THREE.Mesh(slopeWarnGeo, warnMat);
  slopeWarn.position.set(2.0, -1.985, 0);
  group.add(slopeWarn);

  // 3. Pool Interior Walls (Exact sloped profile along North & South walls)
  const buildLongPoolWall = (zPos: number, faceInwardSign: number) => {
    const wallMat = createBasinMaterial(10, 1.8);
    const shape = new THREE.Shape();
    // Shape in XY coordinates: x from -8 to +8, y from floor depth to DECK_Y
    shape.moveTo(-HALF_L, DECK_Y);
    shape.lineTo(HALF_L, DECK_Y);
    shape.lineTo(HALF_L, -2.0);
    shape.lineTo(2.0, -2.0);
    shape.lineTo(-2.0, -0.65);
    shape.lineTo(-HALF_L, -0.65);
    shape.closePath();

    const geo = track(new THREE.ShapeGeometry(shape));
    // Normalize UVs cleanly to world meters for uniform tile sizing
    const uvAttr = geo.attributes.uv;
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(
        i,
        (posAttr.getX(i) + HALF_L) / POOL_LENGTH,
        (posAttr.getY(i) + 2.0) / 2.24
      );
    }
    uvAttr.needsUpdate = true;

    const wall = new THREE.Mesh(geo, wallMat);
    wall.position.z = zPos;
    if (faceInwardSign < 0) {
      wall.rotation.y = Math.PI;
      // Flip shape X when rotated 180 deg around Y -> mirror X back via scale or build mirrored shape
    }
    wall.receiveShadow = true;
    return wall;
  };

  // North wall (z = -HALF_W, facing +Z)
  const northWall = buildLongPoolWall(-HALF_W, 1);
  group.add(northWall);

  // South wall (z = +HALF_W, facing -Z) - mirrored shape so slope aligns at X=+2 (deep) and X=-2 (shallow)
  const southWallMat = createBasinMaterial(10, 1.8);
  const southShape = new THREE.Shape();
  southShape.moveTo(-HALF_L, DECK_Y);
  southShape.lineTo(HALF_L, DECK_Y);
  southShape.lineTo(HALF_L, -0.65);
  southShape.lineTo(2.0, -0.65);
  southShape.lineTo(-2.0, -2.0);
  southShape.lineTo(-HALF_L, -2.0);
  southShape.closePath();
  const southWallGeo = track(new THREE.ShapeGeometry(southShape));
  const sUv = southWallGeo.attributes.uv;
  const sPos2 = southWallGeo.attributes.position;
  for (let i = 0; i < sPos2.count; i++) {
    sUv.setXY(
      i,
      (sPos2.getX(i) + HALF_L) / POOL_LENGTH,
      (sPos2.getY(i) + 2.0) / 2.24
    );
  }
  const southWall = new THREE.Mesh(southWallGeo, southWallMat);
  southWall.position.z = HALF_W;
  southWall.rotation.y = Math.PI;
  southWall.receiveShadow = true;
  group.add(southWall);

  // West wall (shallow end, x = -HALF_L, depth 0.65m)
  const westWallMat = createBasinMaterial(5.6, 0.9);
  const westH = DECK_Y + 0.65;
  const westGeo = track(new THREE.PlaneGeometry(POOL_WIDTH, westH));
  const westWall = new THREE.Mesh(westGeo, westWallMat);
  westWall.position.set(-HALF_L, DECK_Y - westH / 2, 0);
  westWall.rotation.y = Math.PI / 2;
  westWall.receiveShadow = true;
  group.add(westWall);

  // East wall (deep end, x = +HALF_L, depth 2.0m)
  const eastWallMat = createBasinMaterial(5.6, 1.8);
  const eastH = DECK_Y + 2.0;
  const eastGeo = track(new THREE.PlaneGeometry(POOL_WIDTH, eastH));
  const eastWall = new THREE.Mesh(eastGeo, eastWallMat);
  eastWall.position.set(HALF_L, DECK_Y - eastH / 2, 0);
  eastWall.rotation.y = -Math.PI / 2;
  eastWall.receiveShadow = true;
  group.add(eastWall);

  // 4. Depth Marker Plaques (0.65m, 1.20m, 1.60m, 2.00m) on Pool Coping & Waterline Wall
  const depthSpecs = [
    { x: -5.4, label: '0.65m', sub: 'VÙNG NÔNG', isDeep: false },
    { x: -0.6, label: '1.20m', sub: 'CHUYỂN TIẾP', isDeep: false },
    { x: 1.8, label: '1.60m', sub: 'CẢNH BÁO SÂU', isDeep: true },
    { x: 5.2, label: '2.00m', sub: 'VÙNG NƯỚC SÂU', isDeep: true },
  ];

  const plaqueDeckGeo = track(new THREE.PlaneGeometry(1.15, 0.44));
  const plaqueWallGeo = track(new THREE.PlaneGeometry(0.95, 0.36));

  for (const spec of depthSpecs) {
    const tex = track(
      createDepthMarkerTexture(spec.label, spec.sub, spec.isDeep, maxAnisotropy)
    );
    const mat = track(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.4,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );

    // North coping plaque
    const nDeck = new THREE.Mesh(plaqueDeckGeo, mat);
    nDeck.rotation.x = -Math.PI / 2;
    nDeck.position.set(spec.x, DECK_Y + 0.022, -HALF_W - 0.36);
    group.add(nDeck);

    // South coping plaque
    const sDeck = new THREE.Mesh(plaqueDeckGeo, mat);
    sDeck.rotation.x = -Math.PI / 2;
    sDeck.rotation.z = Math.PI;
    sDeck.position.set(spec.x, DECK_Y + 0.022, HALF_W + 0.36);
    group.add(sDeck);

    // North interior waterline/underwater tile marker (visible in underwater view too!)
    const nWall = new THREE.Mesh(plaqueWallGeo, mat);
    nWall.position.set(spec.x, -0.24, -HALF_W + 0.015);
    group.add(nWall);
  }

  // 5. Pool Coping Border & Tiled Surround Deck
  const copingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.52,
      metalness: 0.04,
    })
  );
  const deckMat = track(
    new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.68,
      metalness: 0.03,
    })
  );

  // Outer deck slabs framing the pool opening (X: -14..+14, Z: -10..+10)
  const deckSegments: [number, number, number, number][] = [
    // [width, depth, centerX, centerZ]
    [28, 5.5, 0, -HALF_W - 2.75], // North deck
    [28, 5.5, 0, HALF_W + 2.75], // South deck
    [6, POOL_WIDTH, -HALF_L - 3, 0], // West deck
    [6, POOL_WIDTH, HALF_L + 3, 0], // East deck (deep end rescue deck)
  ];
  for (const [w, d, cx, cz] of deckSegments) {
    const geo = track(new THREE.BoxGeometry(w, 0.2, d));
    const mesh = new THREE.Mesh(geo, deckMat);
    mesh.position.set(cx, DECK_Y - 0.1, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Raised smooth coping stones right around the pool edge
  const copingStrips: [number, number, number, number][] = [
    [POOL_LENGTH + 0.9, 0.45, 0, -HALF_W - 0.225],
    [POOL_LENGTH + 0.9, 0.45, 0, HALF_W + 0.225],
    [0.45, POOL_WIDTH, -HALF_L - 0.225, 0],
    [0.45, POOL_WIDTH, HALF_L + 0.225, 0],
  ];
  for (const [w, d, cx, cz] of copingStrips) {
    const geo = track(new THREE.BoxGeometry(w, 0.04, d));
    const mesh = new THREE.Mesh(geo, copingMat);
    mesh.position.set(cx, DECK_Y + 0.005, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
  }

  // Stainless overflow drainage grate along deck perimeter
  const grateMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.72,
    })
  );
  const grateStrips: [number, number, number, number][] = [
    [POOL_LENGTH + 1.5, 0.16, 0, -HALF_W - 0.62],
    [POOL_LENGTH + 1.5, 0.16, 0, HALF_W + 0.62],
    [0.16, POOL_WIDTH + 1.2, -HALF_L - 0.62, 0],
    [0.16, POOL_WIDTH + 1.2, HALF_L + 0.62, 0],
  ];
  for (const [w, d, cx, cz] of grateStrips) {
    const geo = track(new THREE.BoxGeometry(w, 0.015, d));
    const mesh = new THREE.Mesh(geo, grateMat);
    mesh.position.set(cx, DECK_Y + 0.002, cz);
    group.add(mesh);
  }

  // 6. Anti-Wave Lane Dividers (InstancedMesh floats + tension cables)
  const laneLinesZ = [-1.85, 1.85];
  const floatCountPerLane = 78;
  const totalFloats = laneLinesZ.length * floatCountPerLane;

  // Sculpted grooved anti-wave float geometry (LatheGeometry)
  const floatPoints = [
    new THREE.Vector2(0.02, -0.085),
    new THREE.Vector2(0.068, -0.072),
    new THREE.Vector2(0.076, -0.025),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.076, 0.025),
    new THREE.Vector2(0.068, 0.072),
    new THREE.Vector2(0.02, 0.085),
  ];
  const floatGeo = track(new THREE.LatheGeometry(floatPoints, 14));
  floatGeo.rotateZ(Math.PI / 2); // align along X axis

  const floatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const laneFloatsMesh = new THREE.InstancedMesh(floatGeo, floatMat, totalFloats);
  laneFloatsMesh.castShadow = true;
  laneFloatsMesh.receiveShadow = true;
  laneFloatsMesh.frustumCulled = false;

  const laneFloatBasePositions: { x: number; z: number }[] = [];
  const dummy = new THREE.Object3D();
  const colorRed = new THREE.Color('#ef4444');
  const colorBlue = new THREE.Color('#0284c7');
  const colorWhite = new THREE.Color('#f8fafc');
  const colorYellow = new THREE.Color('#facc15');

  let idx = 0;
  for (const lz of laneLinesZ) {
    // Stainless steel tension cable
    const cableGeo = track(new THREE.CylinderGeometry(0.009, 0.009, POOL_LENGTH, 8));
    cableGeo.rotateZ(Math.PI / 2);
    const cable = new THREE.Mesh(cableGeo, grateMat);
    cable.position.set(0, -0.01, lz);
    group.add(cable);

    for (let i = 0; i < floatCountPerLane; i++) {
      const t = (i + 0.5) / floatCountPerLane;
      const fx = -HALF_L + 0.2 + t * (POOL_LENGTH - 0.4);
      laneFloatBasePositions.push({ x: fx, z: lz });

      dummy.position.set(fx, 0, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      laneFloatsMesh.setMatrixAt(idx, dummy.matrix);

      // Authentic competition lane color coding: red at 3m ends, alternating blue/white/yellow
      const distFromEnd = Math.min(fx - -HALF_L, HALF_L - fx);
      let c = colorBlue;
      if (distFromEnd < 2.6) {
        c = colorRed;
      } else if (Math.abs(fx) < 0.85) {
        c = colorYellow;
      } else {
        c = Math.floor(i / 4) % 2 === 0 ? colorBlue : colorWhite;
      }
      laneFloatsMesh.setColorAt(idx, c);
      idx++;
    }
  }
  laneFloatsMesh.instanceMatrix.needsUpdate = true;
  if (laneFloatsMesh.instanceColor) laneFloatsMesh.instanceColor.needsUpdate = true;
  laneFloatsMesh.computeBoundingSphere();
  group.add(laneFloatsMesh);

  // 7. Stainless Steel Pool Ladders (Composite curved handrails + non-slip rungs)
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
    })
  );
  const rungPadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.78,
      metalness: 0.1,
    })
  );

  const buildPoolLadder = (
    x: number,
    z: number,
    rotY: number,
    submergedDepth: number
  ) => {
    const ladder = new THREE.Group();
    const railSpacing = 0.46;

    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.42, DECK_Y, side * (railSpacing / 2)),
        new THREE.Vector3(0.42, DECK_Y + 0.65, side * (railSpacing / 2)),
        new THREE.Vector3(0.14, DECK_Y + 0.72, side * (railSpacing / 2)),
        new THREE.Vector3(-0.08, DECK_Y + 0.42, side * (railSpacing / 2)),
        new THREE.Vector3(-0.08, -submergedDepth, side * (railSpacing / 2)),
      ]);
      const railGeo = track(new THREE.TubeGeometry(curve, 24, 0.022, 10, false));
      const rail = new THREE.Mesh(railGeo, steelMat);
      rail.castShadow = true;
      ladder.add(rail);

      // Deck escutcheon flange
      const flangeGeo = track(new THREE.CylinderGeometry(0.055, 0.062, 0.025, 16));
      const flange = new THREE.Mesh(flangeGeo, steelMat);
      flange.position.set(0.42, DECK_Y + 0.012, side * (railSpacing / 2));
      ladder.add(flange);
    }

    // Ladder steps
    const stepCount = submergedDepth > 1.0 ? 4 : 2;
    const stepGeo = track(new THREE.BoxGeometry(0.09, 0.025, railSpacing - 0.02));
    const padGeo = track(new THREE.BoxGeometry(0.07, 0.008, railSpacing - 0.08));
    for (let s = 0; s < stepCount; s++) {
      const sy = -0.22 - s * 0.34;
      const step = new THREE.Mesh(stepGeo, steelMat);
      step.position.set(-0.08, sy, 0);
      ladder.add(step);

      const pad = new THREE.Mesh(padGeo, rungPadMat);
      pad.position.set(-0.08, sy + 0.016, 0);
      ladder.add(pad);
    }

    ladder.position.set(x, 0, z);
    ladder.rotation.y = rotY;
    return ladder;
  };

  // Deep-end ladder right beside the rescue target zone!
  group.add(buildPoolLadder(HALF_L, -1.05, 0, 1.48));
  // Shallow-end ladder
  group.add(buildPoolLadder(-HALF_L, -2.9, Math.PI, 0.56));

  // 8. Rescue Station Stanchion Post at Deep End Pool Edge (Mode 3 anchor)
  const rescueStation = new THREE.Group();
  const basePlateGeo = track(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 20));
  const basePlate = new THREE.Mesh(basePlateGeo, steelMat);
  basePlate.position.set(0, 0.015, 0);
  rescueStation.add(basePlate);

  const postGeo = track(new THREE.CylinderGeometry(0.036, 0.042, 0.96, 16));
  const postMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.36,
      metalness: 0.2,
    })
  );
  const post = new THREE.Mesh(postGeo, postMat);
  post.position.set(0, 0.49, 0);
  post.castShadow = true;
  rescueStation.add(post);

  // Reflective white band & top cap
  const bandGeo = track(new THREE.CylinderGeometry(0.039, 0.039, 0.14, 16));
  const bandMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 })
  );
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.position.set(0, 0.72, 0);
  rescueStation.add(band);

  const capGeo = track(new THREE.SphereGeometry(0.046, 14, 10));
  const cap = new THREE.Mesh(capGeo, steelMat);
  cap.position.set(0, 0.98, 0);
  rescueStation.add(cap);

  // Rope cleat hook on post
  const cleatGeo = track(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI));
  const cleat = new THREE.Mesh(cleatGeo, steelMat);
  cleat.position.set(-0.04, 0.52, 0);
  cleat.rotation.z = Math.PI / 2;
  rescueStation.add(cleat);

  rescueStation.position.set(RESCUE_POST_POS.x, DECK_Y, RESCUE_POST_POS.z);
  group.add(rescueStation);

  // 9. Modern Indoor Heated Swimming Pool Hall Architecture
  const wallPaintMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2eef6,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const pillarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd8e4,
      roughness: 0.6,
      metalness: 0.08,
    })
  );
  const windowFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.75,
    })
  );
  const skylightGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color('#c7ebff'),
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.05,
    })
  );

  // Far North Hall Wall (z = -9.5)
  const hallNorthGeo = track(new THREE.BoxGeometry(28, 7.6, 0.35));
  const hallNorth = new THREE.Mesh(hallNorthGeo, wallPaintMat);
  hallNorth.position.set(0, DECK_Y + 3.8, -9.6);
  hallNorth.receiveShadow = true;
  group.add(hallNorth);

  // Architectural columns + frosted tall sunlit window bays along North wall
  const colGeo = track(new THREE.BoxGeometry(0.55, 7.6, 0.65));
  const winPaneGeo = track(new THREE.PlaneGeometry(3.4, 3.8));
  const winFrameGeo = track(new THREE.BoxGeometry(3.55, 3.95, 0.14));
  for (let i = -3; i <= 3; i++) {
    const cx = i * 4.2;
    const col = new THREE.Mesh(colGeo, pillarMat);
    col.position.set(cx, DECK_Y + 3.8, -9.35);
    col.receiveShadow = true;
    group.add(col);

    if (i < 3 && Math.abs(i + 0.5) > 0.7) {
      const wx = cx + 2.1;
      const frame = new THREE.Mesh(winFrameGeo, windowFrameMat);
      frame.position.set(wx, DECK_Y + 4.3, -9.38);
      group.add(frame);

      const pane = new THREE.Mesh(winPaneGeo, skylightGlassMat);
      pane.position.set(wx, DECK_Y + 4.3, -9.29);
      group.add(pane);
    }
  }

  // Brand Wall Banner centered on North Wall ("THỂ THAO HỌC ĐƯỜNG CÁ VOI XANH")
  const bannerBoardGeo = track(new THREE.BoxGeometry(7.2, 1.8, 0.12));
  const bannerFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.35,
      metalness: 0.08,
    })
  );
  const bannerTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0c4a6e,
      roughness: 0.4,
      metalness: 0.35,
    })
  );
  const bannerMesh = new THREE.Mesh(bannerBoardGeo, [
    bannerTrimMat,
    bannerTrimMat,
    bannerTrimMat,
    bannerTrimMat,
    bannerFaceMat,
    bannerTrimMat,
  ]);
  bannerMesh.position.set(0, DECK_Y + 3.65, -9.28);
  group.add(bannerMesh);

  // West & East End Hall Walls (x = -13.6 and x = +13.6)
  const endWallGeo = track(new THREE.BoxGeometry(0.35, 7.6, 20));
  const westHallWall = new THREE.Mesh(endWallGeo, wallPaintMat);
  westHallWall.position.set(-13.6, DECK_Y + 3.8, 0);
  group.add(westHallWall);

  const eastHallWall = new THREE.Mesh(endWallGeo, wallPaintMat);
  eastHallWall.position.set(13.6, DECK_Y + 3.8, 0);
  group.add(eastHallWall);

  // Subtle South Hall Wall (far behind camera so 360 orbit stays enclosed inside indoor hall)
  const southHallWall = new THREE.Mesh(hallNorthGeo, wallPaintMat);
  southHallWall.position.set(0, DECK_Y + 3.8, 9.8);
  group.add(southHallWall);

  // Wooden Acoustic Ceiling + Overhead Skylight Beams
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const ceilingGeo = track(new THREE.PlaneGeometry(28, 20));
  ceilingGeo.rotateX(Math.PI / 2);
  const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceiling.position.set(0, DECK_Y + 7.55, 0);
  group.add(ceiling);

  // Overhead structural beams & warm LED skylight strips
  const beamGeo = track(new THREE.BoxGeometry(0.36, 0.55, 19.6));
  const beamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8d5b34,
      roughness: 0.65,
      metalness: 0.08,
    })
  );
  const ledStripGeo = track(new THREE.BoxGeometry(2.6, 0.08, 12.0));
  const ledStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color('#fff7e6'),
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );

  for (let i = -3; i <= 3; i++) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(i * 4.2, DECK_Y + 7.28, 0);
    group.add(beam);

    if (i < 3) {
      const strip = new THREE.Mesh(ledStripGeo, ledStripMat);
      strip.position.set(i * 4.2 + 2.1, DECK_Y + 7.48, 0);
      group.add(strip);
    }
  }

  // 10. Translucent Animated Water Surface (PBR MeshPhysicalMaterial + GLSL Wave Shader)
  const waterGeo = track(
    new THREE.PlaneGeometry(POOL_LENGTH - 0.02, POOL_WIDTH - 0.02, 120, 68)
  );
  waterGeo.rotateX(-Math.PI / 2); // Lies flat in XZ plane at y = 0

  const waterMaterial = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#19b4dc'),
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: isSoftwareGl ? 0.35 : 0.9,
      clearcoatRoughness: 0.08,
      reflectivity: 0.85,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.uTurbulence = waterUniforms.uTurbulence;
    shader.uniforms.uUnderwaterVis = waterUniforms.uUnderwaterVis;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uTurbulence;
        varying float vWaveElev;
        varying vec3 vWaterWorldPos;

        float evalWave(vec2 p, float t, float turb) {
          float amp = 0.014 + turb * 0.068;
          float w1 = sin(p.x * 0.85 + t * 1.9) * cos(p.y * 0.72 + t * 1.35);
          float w2 = sin((p.x * 0.55 - p.y * 0.95) * 1.35 + t * 2.45) * 0.55;
          float w3 = cos(p.x * 1.9 + p.y * 1.4 - t * 3.1) * 0.28;
          return (w1 + w2 + w3) * amp;
        }`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float eps = 0.08;
        float hC = evalWave(position.xz, uTime, uTurbulence);
        float hX = evalWave(position.xz + vec2(eps, 0.0), uTime, uTurbulence);
        float hZ = evalWave(position.xz + vec2(0.0, eps), uTime, uTurbulence);
        vec3 waveNormal = normalize(vec3(hC - hX, eps, hC - hZ));
        objectNormal = waveNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float elev = evalWave(position.xz, uTime, uTurbulence);
        transformed.y += elev;
        vWaveElev = elev;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTurbulence;
        uniform float uUnderwaterVis;
        varying float vWaveElev;
        varying vec3 vWaterWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 viewDirW = normalize(cameraPosition - vWaterWorldPos);
        float fresnel = pow(1.0 - abs(viewDirW.y), 2.4);
        vec3 shallowTint = vec3(0.24, 0.84, 0.94);
        vec3 deepTint = vec3(0.04, 0.56, 0.78);
        float depthRatio = smoothstep(-2.0, 2.0, vWaterWorldPos.x);
        vec3 baseWater = mix(shallowTint, deepTint, depthRatio);
        float crestFoam = smoothstep(0.025, 0.085, vWaveElev) * (0.25 + uTurbulence * 0.65);
        diffuseColor.rgb = mix(baseWater, vec3(0.86, 0.97, 1.0), clamp(fresnel * 0.42 + crestFoam * 0.55, 0.0, 0.85));
        float baseAlpha = mix(0.46, 0.16, uUnderwaterVis);
        diffuseColor.a = clamp(baseAlpha + fresnel * mix(0.26, 0.08, uUnderwaterVis) + crestFoam * 0.15, 0.12, 0.82);`
      );
  };

  const waterMesh = new THREE.Mesh(waterGeo, waterMaterial);
  waterMesh.position.y = 0;
  waterMesh.renderOrder = 10;
  group.add(waterMesh);

  // Reusable scratch objects for zero-GC updates
  const _dummy = new THREE.Object3D();

  const update = (
    time: number,
    turbulence: number,
    underwaterVisibility: boolean,
    cameraY: number
  ) => {
    causticUniforms.uTime.value = time;
    causticUniforms.uTurbulence.value = turbulence;
    causticUniforms.uVisibilityBoost.value = underwaterVisibility || cameraY < -0.05 ? 1.0 : 0.0;

    waterUniforms.uTime.value = time;
    waterUniforms.uTurbulence.value = turbulence;
    // Automatically boost transparency slightly when underwater visibility is on OR camera dives underwater
    const visFactor = underwaterVisibility ? 1.0 : cameraY < -0.04 ? 0.65 : 0.0;
    waterUniforms.uUnderwaterVis.value = visFactor;

    // Bob lane floats gently with the wave surface
    for (let i = 0; i < laneFloatBasePositions.length; i++) {
      const p = laneFloatBasePositions[i];
      const wy = getWaveHeight(p.x, p.z, time, turbulence);
      _dummy.position.set(p.x, wy - 0.008, p.z);
      _dummy.rotation.set(
        Math.sin(time * 1.4 + p.x) * 0.08 * (0.4 + turbulence),
        0,
        Math.cos(time * 1.2 + p.x * 0.7) * 0.05 * (0.4 + turbulence)
      );
      _dummy.updateMatrix();
      laneFloatsMesh.setMatrixAt(i, _dummy.matrix);
    }
    laneFloatsMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    group,
    waterMesh,
    waterMaterial,
    laneFloatsMesh,
    laneFloatBasePositions,
    update,
    dispose,
  };
}
