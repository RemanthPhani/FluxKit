import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, inject } from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { FrameCallback, MeshHitEvent, ThreeJsSceneConfig } from './three-js-scene.model';
import { RaycastService } from './raycast.service';
import { ThreeJsSceneService } from './three-js-scene.service';

const DEFAULT_CAMERA_POSITION = { x: 0, y: 2, z: 5 } as const;
const DEFAULT_AMBIENT_INTENSITY = 0.6;
const DEFAULT_DIRECTIONAL_INTENSITY = 1.0;
const DEFAULT_DIRECTIONAL_POSITION = { x: 5, y: 10, z: 7.5 } as const;

@Component({
  selector: 'fk-three-js-scene',
  standalone: true,
  templateUrl: './three-js-scene.component.html',
  styleUrls: ['./three-js-scene.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ThreeJsSceneService, RaycastService],
})
export class ThreeJsSceneComponent implements AfterViewInit, OnDestroy {
  @Input() config: ThreeJsSceneConfig = {};
  @Input() sceneLabel: string = 'Interactive 3D scene';
  @Input() enableOrbitControls: boolean = false;
  @Output() meshHit = new EventEmitter<MeshHitEvent>();
  @Output() readonly ready = new EventEmitter<void>();

  @ViewChild('sceneCanvas', { static: true })
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly destroyRef = inject(DestroyRef);
  readonly sceneService = inject(ThreeJsSceneService);
  readonly raycastService = inject(RaycastService);

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private ambientLight!: THREE.AmbientLight;
  private directionalLight!: THREE.DirectionalLight;
  private animationFrameId: number = 0;
  private orbitControls: OrbitControls | null = null;
  private resizeObserver!: ResizeObserver;
  private readonly frameCallbacks = new Set<FrameCallback>();
  private lastFrameTime = 0;
  private environmentMap: THREE.Texture | null = null;
  private readonly cameraTarget = new THREE.Vector3();
  private cameraFlight: { readonly fromPosition: THREE.Vector3; readonly toPosition: THREE.Vector3; readonly fromTarget: THREE.Vector3; readonly toTarget: THREE.Vector3; readonly duration: number; elapsed: number } | null = null;
  private orbitEnabledBeforeFlight = true;

  get threeScene(): THREE.Scene { return this.scene; }
  get threeCamera(): THREE.PerspectiveCamera { return this.camera; }
  get threeRenderer(): THREE.WebGLRenderer { return this.renderer; }
  get canvasElement(): HTMLCanvasElement { return this.canvasRef.nativeElement; }

  setOrbitControlsEnabled(enabled: boolean): void { if (this.orbitControls) this.orbitControls.enabled = enabled; }
  onFrame(callback: FrameCallback): () => void { this.frameCallbacks.add(callback); return () => this.frameCallbacks.delete(callback); }
  getCameraTarget(): THREE.Vector3 { return this.cameraTarget.clone(); }

  flyCameraTo(position: THREE.Vector3, target: THREE.Vector3, duration = 1, minDistance?: number): void {
    if (this.orbitControls) {
      if (!this.cameraFlight) this.orbitEnabledBeforeFlight = this.orbitControls.enabled;
      this.orbitControls.enabled = false;
      this.orbitControls.minDistance = minDistance ?? this.config?.orbitLimits?.minDistance ?? 0;
    }
    this.cameraFlight = { fromPosition: this.camera.position.clone(), toPosition: position.clone(), fromTarget: this.cameraTarget.clone(), toTarget: target.clone(), duration: Math.max(0.01, duration), elapsed: 0 };
  }

  setCameraPose(position: THREE.Vector3, target: THREE.Vector3): void {
    this.cameraFlight = null;
    this.camera.position.copy(position);
    this.cameraTarget.copy(target);
    if (this.orbitControls) this.orbitControls.target.copy(target);
    this.camera.lookAt(target);
  }

  ngAfterViewInit(): void {
    this.initRenderer();
    this.initScene();
    this.sceneService.setScene(this.scene);
    this.initCamera();
    this.initLighting();
    this.applyConfig();
    this.initOrbitControls();
    this.raycastService.initRaycaster(this.scene, this.camera, this.canvasRef.nativeElement);
    this.startAnimationLoop();
    this.attachResizeObserver();
    this.attachPointerListener();
    this.ready.emit();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrameId);
    this.frameCallbacks.clear();
    this.environmentMap?.dispose();
    this.environmentMap = null;
    this.resizeObserver?.disconnect();
    this.canvasRef?.nativeElement?.removeEventListener('pointerup', this.onPointerUp);
    this.orbitControls?.dispose();
    this.orbitControls = null;
    this.renderer?.dispose();
    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m: THREE.Material) => m.dispose());
      }
    });
  }

  private initRenderer(): void {
    const canvas = this.canvasRef.nativeElement;
    const transparent = this.config?.transparentBackground === true;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent });
    if (transparent) this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(canvas.clientWidth || 300, canvas.clientHeight || 300, false);
  }

  private initScene(): void { this.scene = new THREE.Scene(); }

  private initCamera(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth || 300;
    const height = canvas.clientHeight || 300;
    this.camera = new THREE.PerspectiveCamera(this.config?.fov ?? 60, width / height, 0.1, 1000);
    const pos = this.config?.cameraPosition ?? DEFAULT_CAMERA_POSITION;
    this.camera.position.set(pos.x, pos.y, pos.z);
    const target = this.config?.cameraTarget;
    if (target) this.cameraTarget.set(target.x, target.y, target.z);
    this.camera.lookAt(this.cameraTarget);
  }

  private initLighting(): void {
    const lightingCfg = this.config?.lighting ?? {};
    this.ambientLight = new THREE.AmbientLight(0xffffff, lightingCfg.ambientIntensity ?? DEFAULT_AMBIENT_INTENSITY);
    this.scene.add(this.ambientLight);
    this.directionalLight = new THREE.DirectionalLight(0xffffff, lightingCfg.directionalIntensity ?? DEFAULT_DIRECTIONAL_INTENSITY);
    const dirPos = lightingCfg.directionalPosition ?? DEFAULT_DIRECTIONAL_POSITION;
    this.directionalLight.position.set(dirPos.x, dirPos.y, dirPos.z);
    this.scene.add(this.directionalLight);
  }

  private applyConfig(): void {
    const cfg = this.config ?? {};
    if (cfg.enableShadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.directionalLight.castShadow = true;
      const shadow = this.directionalLight.shadow;
      shadow.mapSize.set(2048, 2048);
      shadow.camera.left = -6; shadow.camera.right = 6; shadow.camera.top = 6; shadow.camera.bottom = -6;
      shadow.camera.far = 40; shadow.bias = -0.0004; shadow.normalBias = 0.02;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (cfg.fog != null) this.scene.fog = new THREE.Fog(cfg.fog.color, cfg.fog.near, cfg.fog.far);
    if (cfg.background) this.scene.background = new THREE.Color(cfg.background);
    if (cfg.environment) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.environmentMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.scene.environment = this.environmentMap;
      this.scene.environmentIntensity = cfg.environment.intensity;
    }
  }

  private initOrbitControls(): void {
    if (!this.enableOrbitControls) return;
    this.orbitControls = new OrbitControls(this.camera, this.canvasRef.nativeElement);
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.05;
    this.orbitControls.minPolarAngle = 0;
    this.orbitControls.maxPolarAngle = Math.PI / 2;
    const limits = this.config?.orbitLimits;
    if (limits) { this.orbitControls.minDistance = limits.minDistance; this.orbitControls.maxDistance = limits.maxDistance; }
    this.orbitControls.target.copy(this.cameraTarget);
  }

  private updateCameraFlight(delta: number): void {
    const flight = this.cameraFlight;
    if (!flight) return;
    flight.elapsed += delta;
    const t = Math.min(1, flight.elapsed / flight.duration);
    const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    this.camera.position.lerpVectors(flight.fromPosition, flight.toPosition, k);
    this.cameraTarget.lerpVectors(flight.fromTarget, flight.toTarget, k);
    if (this.orbitControls) this.orbitControls.target.copy(this.cameraTarget);
    this.camera.lookAt(this.cameraTarget);
    if (t >= 1) { this.cameraFlight = null; if (this.orbitControls) this.orbitControls.enabled = this.orbitEnabledBeforeFlight; }
  }

  private startAnimationLoop(): void {
    this.lastFrameTime = performance.now();
    const animate = (): void => {
      this.animationFrameId = requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min((now - this.lastFrameTime) / 1000, 0.1);
      this.lastFrameTime = now;
      this.frameCallbacks.forEach((callback) => callback(delta));
      this.updateCameraFlight(delta);
      if (!this.cameraFlight) this.orbitControls?.update();
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  private attachResizeObserver(): void {
    const canvas = this.canvasRef.nativeElement;
    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  private onResize(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private attachPointerListener(): void { this.canvasRef.nativeElement.addEventListener('pointerup', this.onPointerUp); }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.meshHit.observed) return;
    const hit = this.raycastService.performRaycast(event);
    if (hit) this.meshHit.emit(hit);
  };

  addObject(obj: THREE.Object3D): void { this.scene.add(obj); }
  removeObject(obj: THREE.Object3D): void { this.scene.remove(obj); }
  setAmbientIntensity(intensity: number): void { this.ambientLight.intensity = intensity; }
  setDirectionalLight(intensity: number, position?: { x: number; y: number; z: number }): void {
    this.directionalLight.intensity = intensity;
    if (position) this.directionalLight.position.set(position.x, position.y, position.z);
  }
}
