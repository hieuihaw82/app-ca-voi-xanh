import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HOTSPOTS } from '../data/education';
import {
  AnchorKey,
  CameraPreset,
  ProjectedHotspot,
  RescuePhase,
  SkillMode,
} from '../types';
import {
  buildPoolEnvironment,
  DECK_Y,
  getWaveHeight,
  HALF_L,
  HALF_W,
  PoolEnvironmentHandles,
  RESCUE_POST_POS,
} from './poolEnvironment';
import {
  buildRescueEquipment,
  RescueEquipmentHandles,
} from './rescueEquipment';
import { AquaticSoundEngine } from './soundEngine';
import { buildSwimmer, SwimmerRig } from './swimmer';
import { buildWhaleMascot, WhaleMascotHandles } from './whaleMascot';
import { haptics } from '../utils/haptics';

export interface SceneCallbacks {
  onRescuePhaseChange: (phase: RescuePhase) => void;
  onHotspotsProjected: (projected: ProjectedHotspot[]) => void;
  onWebglError?: (message: string) => void;
}

export interface SceneSettingsInput {
  mode: SkillMode;
  speed: number;
  turbulence: number;
  underwaterVisibility: boolean;
  showHotspots: boolean;
  isPaused: boolean;
}

// Detect software WebGL via GPU renderer string (never userAgent)
function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PoolSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget;

  private poolEnv: PoolEnvironmentHandles;
  private swimmer: SwimmerRig;
  private whale: WhaleMascotHandles;
  private rescueEquip: RescueEquipmentHandles;
  private sound: AquaticSoundEngine;

  private settings: SceneSettingsInput = {
    mode: 'back-float',
    speed: 1.0,
    turbulence: 0.25,
    underwaterVisibility: false,
    showHotspots: true,
    isPaused: false,
  };

  // Rescue simulation state
  private rescuePhase: RescuePhase = 'idle';
  private rescueTimer = 0;
  private swimmerRescueX = 2.6;
  private splashTriggeredForThrow = false;
  private pullHapticCooldown = 0;
  private throwIsHit = true;
  private throwTargetX = 3.24;
  private throwTargetZ = 0;
  private missReelDuration = 1.25;

  // Camera preset smooth transition state
  private activePreset: CameraPreset = 'overview';
  private isCameraTransitioning = false;
  private camTargetPos = new THREE.Vector3();
  private camTargetLook = new THREE.Vector3();

  // Loop & timing state
  private simTime = 0;
  private lastPerfTime = performance.now();
  private frameId = 0;
  private isDisposed = false;

  // Scratch vectors (Zero-GC per frame)
  private readonly _buoyPos = new THREE.Vector3();
  private readonly _emitPos = new THREE.Vector3();
  private readonly _projVec = new THREE.Vector3();
  private readonly _projectedResults: ProjectedHotspot[] = [];
  private readonly _aboveFogColor = new THREE.Color('#d6eaf6');
  private readonly _underFogColor = new THREE.Color('#0c6990');
  private readonly _fogBlend = new THREE.Color();

  private handleResizeBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Renderer setup (ACESFilmicToneMapping + SRGBColorSpace + Software-GL guard)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    const isMobileViewport = Math.min(initW, initH) < 768;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(initW, initH);

    container.innerHTML = '';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Horizon Fog & Studio RoomEnvironment PBR Reflections
    this.scene = new THREE.Scene();
    this.scene.background = this._aboveFogColor.clone();
    this.scene.fog = new THREE.FogExp2('#d6eaf6', 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. Camera & Damped OrbitControls (auto-widens FOV cleanly on portrait phones)
    const w = initW;
    const h = initH;
    const aspect = w / Math.max(1, h);
    const responsiveFov =
      aspect < 1 ? THREE.MathUtils.clamp(44 + (1 - aspect) * 30, 44, 60) : 44;
    this.camera = new THREE.PerspectiveCamera(responsiveFov, aspect, 0.1, 80);
    this.camera.position.set(-2.5, 4.4, 8.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = isMobileViewport ? 0.85 : 1.0;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 18.0;
    this.controls.maxPolarAngle = Math.PI * 0.88; // Allow looking up from underwater!
    this.controls.minPolarAngle = 0.12;
    this.controls.target.set(-0.5, -0.1, 0);

    // Cancel scripted preset glide whenever user manually orbits/pans/zooms
    this.controls.addEventListener('start', () => {
      this.isCameraTransitioning = false;
    });

    // 4. Balanced 3-Point Warm/Cool Indoor Heated Pool Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#d4eefc', '#135a78', 0.72);
    hemiLight.position.set(0, 12, 0);
    this.scene.add(hemiLight);

    // Warm skylight directional key light with tight shadow frustum
    const keyLight = new THREE.DirectionalLight('#fff5e0', 1.48);
    keyLight.position.set(-4, 11, 5.5);
    keyLight.castShadow = !this.isSoftwareGl;
    const shadowRes = isMobileViewport ? 1024 : 2048;
    keyLight.shadow.mapSize.width = shadowRes;
    keyLight.shadow.mapSize.height = shadowRes;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 10.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    // Cool skylight rim / fill from far windows
    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.65);
    fillLight.position.set(6, 6, -7);
    this.scene.add(fillLight);

    // Subtle upward cyan aquatic bounce light illuminating underwater swimmer limbs clearly
    const aquaBounce = new THREE.DirectionalLight('#38bdf8', 0.42);
    aquaBounce.position.set(1, -5, 2);
    this.scene.add(aquaBounce);

    // 5. Build Scene Modules
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.poolEnv = buildPoolEnvironment(maxAniso, this.isSoftwareGl);
    this.scene.add(this.poolEnv.group);

    this.swimmer = buildSwimmer();
    this.scene.add(this.swimmer.root);

    this.whale = buildWhaleMascot();
    this.scene.add(this.whale.group);

    this.rescueEquip = buildRescueEquipment();
    this.scene.add(this.rescueEquip.group);

    this.sound = new AquaticSoundEngine();

    // Initialize default camera preset
    this.applyCameraPreset('overview', true);

    // Pre-warm shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event listeners
    this.handleResizeBound = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResizeBound);

    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebglError?.('Kết nối đồ họa 3D tạm gián đoạn. Đang khôi phục...');
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onWebglError?.('');
    };
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLostBound
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    // Start paced render loop
    this.lastPerfTime = performance.now();
    this.tick();
  }

  public updateSettings(next: Partial<SceneSettingsInput>): void {
    const prevMode = this.settings.mode;
    this.settings = { ...this.settings, ...next };

    if (next.mode && next.mode !== prevMode) {
      // Reset rescue state when switching modes
      this.resetRescue();
      // Gently re-frame current camera preset onto the new mode's zone
      this.applyCameraPreset(this.activePreset, false);
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    const prevUnderwater = this.activePreset === 'underwater';
    const nextUnderwater = preset === 'underwater';
    this.activePreset = preset;
    this.applyCameraPreset(preset, false);
    haptics.cameraShift(nextUnderwater);
    if (prevUnderwater !== nextUnderwater) {
      this.sound.playCameraDive(nextUnderwater);
    } else {
      this.sound.playUiClick(1.12);
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.sound.setEnabled(enabled);
    if (enabled) {
      this.sound.playUiClick(1.25);
    }
  }

  public unlockAudio(): void {
    this.sound.unlock();
  }

  public playUiClick(pitch = 1.0): void {
    this.sound.playUiClick(pitch);
  }

  public playStarChime(): void {
    this.sound.playStarChime();
  }

  public playChallengeStart(): void {
    this.sound.playChallengeStart();
  }

  public playWrongTone(): void {
    this.sound.playWrongTone();
  }

  public playCountdownTick(): void {
    this.sound.playCountdownTick();
  }

  public playVictoryChime(): void {
    this.sound.playRescueSuccess();
  }

  public triggerRescueThrow(
    aimValue = 0.5,
    targetHalfWidth = 0.13,
    fastRetry = false
  ): { started: boolean; hit: boolean; direction: 'short' | 'far' | 'hit' } {
    if (this.settings.mode !== 'indirect-rescue') {
      return { started: false, hit: false, direction: 'short' };
    }
    if (this.rescuePhase === 'idle') {
      const clampedAim = THREE.MathUtils.clamp(aimValue, 0, 1);
      const delta = clampedAim - 0.5;
      const isHit = Math.abs(delta) <= targetHalfWidth;
      const direction: 'short' | 'far' | 'hit' = isHit
        ? 'hit'
        : delta < 0
        ? 'short'
        : 'far';

      this.throwIsHit = isHit;
      this.missReelDuration = fastRetry ? 0.85 : 1.3;

      if (isHit) {
        // Lands right within arm's reach in front of the distressed swimmer
        this.throwTargetX = this.swimmerRescueX + 0.64;
        this.throwTargetZ = delta * 0.4;
      } else if (direction === 'short') {
        // Falls noticeably short between the east pool deck and the distressed swimmer
        const normShort = THREE.MathUtils.clamp(
          clampedAim / Math.max(0.05, 0.5 - targetHalfWidth),
          0,
          1
        );
        this.throwTargetX = THREE.MathUtils.lerp(
          5.95,
          this.swimmerRescueX + 1.85,
          normShort
        );
        this.throwTargetZ = -0.95;
      } else {
        // Overshoots far past the distressed swimmer toward the middle of the pool
        const normFar = THREE.MathUtils.clamp(
          (clampedAim - (0.5 + targetHalfWidth)) /
            Math.max(0.05, 0.5 - targetHalfWidth),
          0,
          1
        );
        this.throwTargetX = THREE.MathUtils.lerp(
          this.swimmerRescueX - 1.15,
          this.swimmerRescueX - 2.45,
          normFar
        );
        this.throwTargetZ = 1.05;
      }

      this.rescuePhase = 'throwing';
      this.rescueTimer = 0;
      this.splashTriggeredForThrow = false;
      this.sound.playBuoyThrow();
      haptics.buoyThrow();
      this.callbacks.onRescuePhaseChange('throwing');
      return { started: true, hit: isHit, direction };
    } else if (this.rescuePhase === 'rescued') {
      this.resetRescue();
      return { started: false, hit: false, direction: 'hit' };
    }
    return { started: false, hit: false, direction: 'short' };
  }

  public resetRescue(): void {
    this.rescuePhase = 'idle';
    this.rescueTimer = 0;
    this.swimmerRescueX = 2.6;
    this.splashTriggeredForThrow = false;
    this.throwIsHit = true;
    this.throwTargetX = 3.24;
    this.throwTargetZ = 0;
    this.callbacks.onRescuePhaseChange('idle');
  }

  private getActiveFocusX(): number {
    if (this.settings.mode === 'back-float') return -1.0;
    if (this.settings.mode === 'tread-water') return 3.2;
    return this.swimmerRescueX;
  }

  private applyCameraPreset(preset: CameraPreset, immediate: boolean): void {
    const fx = this.getActiveFocusX();
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const isPortraitPhone = w < 640 && w < h;
    const portraitZBoost = isPortraitPhone ? 1.85 : 0;

    if (preset === 'overview') {
      if (this.settings.mode === 'back-float') {
        this.camTargetPos.set(-3.2, 4.1 + (isPortraitPhone ? 0.45 : 0), 7.6 + portraitZBoost);
        this.camTargetLook.set(-0.8, -0.1, -0.4);
      } else if (this.settings.mode === 'tread-water') {
        this.camTargetPos.set(0.6, 3.8 + (isPortraitPhone ? 0.45 : 0), 7.4 + portraitZBoost);
        this.camTargetLook.set(2.8, -0.25, -0.2);
      } else {
        // Frame both distressed swimmer in deep zone & rescue station on east edge cleanly on mobile
        this.camTargetPos.set(4.8, 4.2 + (isPortraitPhone ? 0.65 : 0), 8.2 + (isPortraitPhone ? 2.4 : 0));
        this.camTargetLook.set(5.1, -0.1, 0.0);
      }
    } else if (preset === 'underwater') {
      // Camera dives smoothly INSIDE the crystal-clear pool basin looking slightly upward at submerged limbs!
      const underZBoost = isPortraitPhone ? 0.75 : 0;
      if (this.settings.mode === 'back-float') {
        this.camTargetPos.set(fx + 0.6, -0.95, 2.75 + underZBoost);
        this.camTargetLook.set(fx, -0.18, 0.0);
      } else if (this.settings.mode === 'tread-water') {
        this.camTargetPos.set(fx - 1.15, -1.08, 2.65 + underZBoost);
        this.camTargetLook.set(fx, -0.62, 0.0);
      } else {
        this.camTargetPos.set(fx + 0.65, -1.05, 2.85 + underZBoost);
        this.camTargetLook.set(fx + 0.3, -0.5, 0.0);
      }
    } else {
      // Close-up inspection of head, airway clearance, and hand/buoy technique
      const closeZBoost = isPortraitPhone ? 0.65 : 0;
      if (this.settings.mode === 'back-float') {
        this.camTargetPos.set(fx - 1.55, 1.05, 1.85 + closeZBoost);
        this.camTargetLook.set(fx - 0.15, -0.02, 0.0);
      } else if (this.settings.mode === 'tread-water') {
        this.camTargetPos.set(fx - 0.85, 0.85, 2.15 + closeZBoost);
        this.camTargetLook.set(fx, -0.22, 0.0);
      } else {
        this.camTargetPos.set(fx + 1.5, 1.15, 2.45 + closeZBoost);
        this.camTargetLook.set(fx + 0.35, -0.05, 0.0);
      }
    }

    if (immediate) {
      this.camera.position.copy(this.camTargetPos);
      this.controls.target.copy(this.camTargetLook);
      this.controls.update();
      this.isCameraTransitioning = false;
    } else {
      this.isCameraTransitioning = true;
    }
  }

  private updateRescueSimulation(dt: number): {
    buoyTiltX: number;
    buoyTiltZ: number;
    ropeSlack: number;
    progress: number;
  } {
    const startX = RESCUE_POST_POS.x - 0.12;
    const startY = DECK_Y + 0.1;
    const startZ = RESCUE_POST_POS.z + 0.42;

    const landX = this.swimmerRescueX + 0.64;
    const waveAtBuoy = getWaveHeight(
      this._buoyPos.x,
      this._buoyPos.z,
      this.simTime,
      this.settings.turbulence
    );

    if (this.rescuePhase === 'idle') {
      this._buoyPos.set(startX, startY, startZ);
      return { buoyTiltX: 0, buoyTiltZ: 0, ropeSlack: 0.04, progress: 0 };
    }

    if (this.rescuePhase === 'throwing') {
      const throwDuration = this.throwIsHit ? 1.05 : 0.92;
      this.rescueTimer += dt;
      const t = Math.min(1, this.rescueTimer / throwDuration);
      // Smooth ease-out horizontal travel + parabolic vertical arc toward aim landing coordinates
      const easeX = 1 - Math.pow(1 - t, 2);
      const bx = THREE.MathUtils.lerp(startX, this.throwTargetX, easeX);
      const bz = THREE.MathUtils.lerp(startZ, this.throwTargetZ, t);
      const arcPeak = this.throwIsHit ? 1.95 : 1.65;
      const arcY = Math.sin(t * Math.PI) * arcPeak;
      const by = THREE.MathUtils.lerp(startY, waveAtBuoy + 0.02, t) + arcY;

      this._buoyPos.set(bx, by, bz);

      if (t >= 1) {
        if (!this.splashTriggeredForThrow) {
          this.splashTriggeredForThrow = true;
          this.rescueEquip.triggerSplashBurst(this._buoyPos);
          this.sound.playSplashdown();
          if (this.throwIsHit) {
            haptics.splashdown();
          } else {
            this.sound.playWrongTone();
            haptics.wrongTap();
          }
        }
        if (this.throwIsHit) {
          this.rescuePhase = 'grabbing';
          this.rescueTimer = 0;
          this.callbacks.onRescuePhaseChange('grabbing');
        } else {
          this.rescuePhase = 'missed';
          this.rescueTimer = 0;
          this.callbacks.onRescuePhaseChange('missed');
        }
      }
      return {
        buoyTiltX: Math.sin(t * Math.PI) * 0.45,
        buoyTiltZ: (1 - t) * 0.55,
        ropeSlack: 0.35 + Math.sin(t * Math.PI) * 0.55,
        progress: t,
      };
    }

    if (this.rescuePhase === 'missed') {
      // Missed throw: buoy bobs briefly where it splashed, then rope smoothly reels it back to the edge to retry!
      this.rescueTimer += dt;
      const totalDur = this.missReelDuration;
      const pausePortion = 0.28;
      const t = Math.min(1, this.rescueTimer / totalDur);
      const reelT =
        t <= pausePortion ? 0 : (t - pausePortion) / (1 - pausePortion);
      const smoothReel = reelT * reelT * (3 - 2 * reelT);

      const bx = THREE.MathUtils.lerp(this.throwTargetX, startX, smoothReel);
      const bz = THREE.MathUtils.lerp(this.throwTargetZ, startZ, smoothReel);
      const waterY =
        getWaveHeight(bx, bz, this.simTime, this.settings.turbulence) + 0.015;
      const liftToDeck = Math.pow(smoothReel, 3);
      const by = THREE.MathUtils.lerp(waterY, startY, liftToDeck);

      this._buoyPos.set(bx, by, bz);

      if (t >= 1) {
        this.rescuePhase = 'idle';
        this.rescueTimer = 0;
        this.splashTriggeredForThrow = false;
        this.callbacks.onRescuePhaseChange('idle');
      }

      return {
        buoyTiltX: Math.sin(this.simTime * 5.0) * 0.14 * (1 - smoothReel),
        buoyTiltZ: -0.18 * smoothReel,
        ropeSlack: THREE.MathUtils.lerp(0.32, 0.05, smoothReel),
        progress: t,
      };
    }

    if (this.rescuePhase === 'grabbing') {
      const grabDuration = 1.05;
      this.rescueTimer += dt;
      const t = Math.min(1, this.rescueTimer / grabDuration);
      this._buoyPos.set(
        landX,
        getWaveHeight(landX, 0, this.simTime, this.settings.turbulence) + 0.01,
        0
      );
      if (t >= 1) {
        this.rescuePhase = 'pulling';
        this.rescueTimer = 0;
        this.callbacks.onRescuePhaseChange('pulling');
      }
      return {
        buoyTiltX: Math.sin(this.simTime * 3.5) * 0.08,
        buoyTiltZ: -0.06,
        ropeSlack: THREE.MathUtils.lerp(0.45, 0.14, t),
        progress: t,
      };
    }

    if (this.rescuePhase === 'pulling') {
      const pullDuration = 4.2;
      this.rescueTimer += dt;
      const t = Math.min(1, this.rescueTimer / pullDuration);
      const smoothT = t * t * (3 - 2 * t);
      this.swimmerRescueX = THREE.MathUtils.lerp(2.6, 7.12, smoothT);

      const bx = this.swimmerRescueX + 0.52;
      const by =
        getWaveHeight(bx, 0, this.simTime, this.settings.turbulence) + 0.015;
      this._buoyPos.set(bx, by, 0);

      // Gently follow the rescued swimmer if in Close-up or Underwater preset
      if (this.activePreset !== 'overview' && !this.isCameraTransitioning) {
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.swimmerRescueX + 0.3,
          3.5,
          dt
        );
      }

      this.pullHapticCooldown -= dt;
      if (this.pullHapticCooldown <= 0) {
        haptics.ropePullTick();
        this.pullHapticCooldown = 0.65;
      }

      if (t >= 1) {
        this.rescuePhase = 'rescued';
        this.rescueTimer = 0;
        this.sound.playRescueSuccess();
        haptics.celebrate();
        this.callbacks.onRescuePhaseChange('rescued');
      }
      return {
        buoyTiltX: Math.sin(this.simTime * 2.4) * 0.04,
        buoyTiltZ: -0.1,
        ropeSlack: 0.04, // Taut rope during steady pull!
        progress: t,
      };
    }

    // Rescued at pool edge
    this.swimmerRescueX = 7.36;
    const restX = 7.22;
    const restZ = 0.68;
    const by =
      getWaveHeight(restX, restZ, this.simTime, this.settings.turbulence) + 0.01;
    this._buoyPos.set(restX, by, restZ);
    return {
      buoyTiltX: Math.sin(this.simTime * 1.8) * 0.06,
      buoyTiltZ: Math.cos(this.simTime * 1.5) * 0.06,
      ropeSlack: 0.18,
      progress: 1,
    };
  }

  private projectHotspots(): void {
    if (!this.settings.showHotspots) return;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this._projectedResults.length = 0;

    // 1. Project raw 3D body anchor points to 2D viewport coordinates
    let sumX = 0;
    let sumY = 0;
    let visibleCount = 0;

    for (let i = 0; i < HOTSPOTS.length; i++) {
      const h = HOTSPOTS[i];
      if (h.mode !== this.settings.mode) continue;

      const anchor = this.getAnchorObject(h.anchorKey);
      if (!anchor) continue;

      anchor.getWorldPosition(this._projVec);
      this._projVec.project(this.camera);

      const inFront = this._projVec.z >= -1 && this._projVec.z <= 1;
      const ax = (this._projVec.x * 0.5 + 0.5) * width;
      const ay = (-this._projVec.y * 0.5 + 0.5) * height;
      const isVisible =
        inFront && ax > 20 && ax < width - 20 && ay > 64 && ay < height - 125;

      if (isVisible) {
        sumX += ax;
        sumY += ay;
        visibleCount++;
      }

      this._projectedResults.push({
        id: h.id,
        anchorX: ax,
        anchorY: ay,
        labelX: ax,
        labelY: ay,
        visible: isVisible,
      });
    }

    const isNarrow = width < 640;

    // 2. Push labels radially outward from cluster centroid so they frame the swimmer instead of covering them
    if (visibleCount > 0) {
      const cx = sumX / visibleCount;
      const cy = sumY / visibleCount;
      const offsetX = isNarrow ? 44 : 74;
      const offsetY = isNarrow ? 36 : 54;

      for (let i = 0; i < this._projectedResults.length; i++) {
        const item = this._projectedResults[i];
        if (!item.visible) continue;

        let dx = item.anchorX - cx;
        let dy = item.anchorY - cy;
        const dist = Math.hypot(dx, dy);

        if (dist < 10) {
          // Deterministic spread angle if anchor sits directly on centroid
          const ang = -Math.PI * 0.65 + i * 1.35;
          dx = Math.cos(ang);
          dy = Math.sin(ang);
        } else {
          dx /= dist;
          dy /= dist;
        }

        // Offset labels outward so the swimmer silhouette remains unobstructed
        item.labelX = item.anchorX + dx * offsetX;
        item.labelY = item.anchorY + dy * offsetY;
      }

      // 3. Iterative 2D bounding-box collision resolution (mobile-aware margins & sizes!)
      const boxW = isNarrow ? 148 : 192;
      const boxH = isNarrow ? 34 : 38;
      const minX = isNarrow ? 76 : 104;
      const maxX = Math.max(minX + 10, width - minX);
      const minY = isNarrow ? 72 : 92;
      const maxY = Math.max(minY + 10, height - (isNarrow ? 164 : 156));

      for (let iter = 0; iter < 5; iter++) {
        for (let i = 0; i < this._projectedResults.length; i++) {
          const a = this._projectedResults[i];
          if (!a.visible) continue;

          for (let j = i + 1; j < this._projectedResults.length; j++) {
            const b = this._projectedResults[j];
            if (!b.visible) continue;

            const overlapX = boxW - Math.abs(a.labelX - b.labelX);
            const overlapY = boxH - Math.abs(a.labelY - b.labelY);

            if (overlapX > 0 && overlapY > 0) {
              // Separate predominantly along the smaller overlap axis (usually vertical for wide text pills)
              if (overlapY <= overlapX * 0.6) {
                const dirY = a.labelY <= b.labelY ? -1 : 1;
                const push = overlapY * 0.55 + 2;
                a.labelY += dirY * push;
                b.labelY -= dirY * push;
              } else {
                const dirX = a.labelX <= b.labelX ? -1 : 1;
                const push = overlapX * 0.55 + 2;
                a.labelX += dirX * push;
                b.labelX -= dirX * push;
              }
            }
          }

          // Clamp cleanly inside safe viewport margins (below top header, above bottom dock)
          a.labelX = THREE.MathUtils.clamp(a.labelX, minX, maxX);
          a.labelY = THREE.MathUtils.clamp(a.labelY, minY, maxY);
        }
      }
    }

    this.callbacks.onHotspotsProjected(this._projectedResults);
  }

  private getAnchorObject(key: AnchorKey): THREE.Object3D | null {
    if (key === 'buoy') return this.rescueEquip.buoyAnchor;
    if (key === 'rescuePost') return this.rescueEquip.postAnchor;
    return this.swimmer.anchors[key];
  }

  private clampCameraInsideHall(): void {
    this.camera.position.x = THREE.MathUtils.clamp(
      this.camera.position.x,
      -12.5,
      12.5
    );
    this.camera.position.z = THREE.MathUtils.clamp(
      this.camera.position.z,
      -8.6,
      8.9
    );

    // If camera is horizontally outside the pool basin, keep it above the pool deck
    const insidePoolXZ =
      Math.abs(this.camera.position.x) < HALF_L - 0.25 &&
      Math.abs(this.camera.position.z) < HALF_W - 0.25;

    const minY = insidePoolXZ ? -1.78 : DECK_Y + 0.28;
    this.camera.position.y = THREE.MathUtils.clamp(
      this.camera.position.y,
      minY,
      DECK_Y + 6.9
    );
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.isDisposed) return;

    const now = performance.now();
    const rawDt = Math.min((now - this.lastPerfTime) / 1000, 0.1);
    this.lastPerfTime = now;

    const simDt = this.settings.isPaused ? 0 : rawDt * this.settings.speed;
    this.simTime += simDt;

    // 1. Update smooth camera preset transition (frame-rate independent damp)
    if (this.isCameraTransitioning) {
      const camLambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.camTargetPos.x,
        camLambda,
        rawDt
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.camTargetPos.y,
        camLambda,
        rawDt
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.camTargetPos.z,
        camLambda,
        rawDt
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.camTargetLook.x,
        camLambda,
        rawDt
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.camTargetLook.y,
        camLambda,
        rawDt
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.camTargetLook.z,
        camLambda,
        rawDt
      );

      if (
        this.camera.position.distanceToSquared(this.camTargetPos) < 0.0012 &&
        this.controls.target.distanceToSquared(this.camTargetLook) < 0.0012
      ) {
        this.isCameraTransitioning = false;
      }
    }

    this.controls.update();
    this.clampCameraInsideHall();

    // 2. Smoothly shift indoor fog when diving underwater vs above water
    const isUnder = this.camera.position.y < -0.02;
    const fog = this.scene.fog as THREE.FogExp2;
    const targetBg = isUnder ? this._underFogColor : this._aboveFogColor;
    this._fogBlend.copy(fog.color).lerp(targetBg, Math.min(1, rawDt * 8));
    fog.color.copy(this._fogBlend);
    (this.scene.background as THREE.Color).copy(this._fogBlend);
    const targetDensity = isUnder
      ? this.settings.underwaterVisibility
        ? 0.028
        : 0.055
      : 0.014;
    fog.density = THREE.MathUtils.damp(fog.density, targetDensity, 6, rawDt);

    // 3. Update Pool Environment (Waves, Caustics, Lane Floats)
    this.poolEnv.update(
      this.simTime,
      this.settings.turbulence,
      this.settings.underwaterVisibility,
      this.camera.position.y
    );

    // 4. Update Blue Whale Mascot Buoy
    this.whale.update(this.simTime, this.settings.turbulence);

    // 5. Update Rescue Equipment & Swimmer Kinematics
    const rescueOut = this.updateRescueSimulation(simDt);
    const isRescueMode = this.settings.mode === 'indirect-rescue';
    this.rescueEquip.updateBuoyAndRope(
      this._buoyPos,
      rescueOut.buoyTiltX,
      rescueOut.buoyTiltZ,
      rescueOut.ropeSlack,
      isRescueMode
    );

    this.swimmer.update({
      mode: this.settings.mode,
      rescuePhase: this.rescuePhase,
      rescueProgress: rescueOut.progress,
      swimmerWorldX: this.swimmerRescueX,
      time: this.simTime,
      dt: Math.max(simDt, 0.001),
      turbulence: this.settings.turbulence,
      showMotionGuides:
        this.settings.underwaterVisibility || this.camera.position.y < -0.05,
    });

    // 6. Update Water Bubbles & Splash Droplets
    const emitX = this.getActiveFocusX();
    this._emitPos.set(emitX, 0, 0);
    let particleIntensity = 0.25;
    let underwaterBubbles = true;
    if (this.settings.mode === 'back-float') {
      particleIntensity = 0.22;
      underwaterBubbles = true;
    } else if (this.settings.mode === 'tread-water') {
      particleIntensity = 0.65;
      underwaterBubbles = true;
    } else if (
      this.rescuePhase === 'idle' ||
      this.rescuePhase === 'throwing' ||
      this.rescuePhase === 'missed'
    ) {
      particleIntensity = 1.45;
      underwaterBubbles = false; // Vigorous distressed splashing!
    } else if (this.rescuePhase === 'pulling') {
      particleIntensity = 0.55;
      underwaterBubbles = true;
    } else {
      particleIntensity = 0.12;
      underwaterBubbles = true;
    }
    this.rescueEquip.updateParticles(
      this.simTime,
      simDt,
      this._emitPos,
      particleIntensity,
      underwaterBubbles
    );

    // 7. Update Procedural Aquatic Sound Engine
    this.sound.update({
      dt: rawDt,
      mode: this.settings.mode,
      rescuePhase: this.rescuePhase,
      turbulence: this.settings.turbulence,
      speed: this.settings.speed,
      isPaused: this.settings.isPaused,
      cameraUnderwater: isUnder,
    });

    // 8. Render & Project 3D Hotspot Positions
    this.renderer.render(this.scene, this.camera);
    this.projectHotspots();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    const isMobileViewport = Math.min(w, h) < 768;

    this.camera.aspect = aspect;
    this.camera.fov =
      aspect < 1 ? THREE.MathUtils.clamp(44 + (1 - aspect) * 30, 44, 60) : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, isMobileViewport ? 1.5 : 2)
    );
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLostBound
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound
    );

    this.controls.dispose();
    this.sound.dispose();
    this.poolEnv.dispose();
    this.swimmer.dispose();
    this.whale.dispose();
    this.rescueEquip.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
  }
}
