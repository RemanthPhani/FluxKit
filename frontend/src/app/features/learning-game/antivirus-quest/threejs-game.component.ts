import {
  AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component,
  ElementRef, Input, OnDestroy, ViewChild, inject, signal,
} from '@angular/core';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EventBusService } from '../../../core/services/event-bus.service';

type ZombieState = 'IDLE' | 'WALK' | 'ATK' | 'DEAD';

interface ZombieInstance {
  group: THREE.Group; mixer: THREE.AnimationMixer;
  clips: Record<string, THREE.AnimationAction>;
  state: ZombieState; hp: number; attackTimer: number; deathTimer: number; speed: number;
}
interface KeyPickup  { mesh: THREE.Group; word: string; collected: boolean; }
interface AmmoPack   { mesh: THREE.Mesh; collected: boolean; }
interface HealthItem { group: THREE.Group; collected: boolean; phase: number; }

@Component({
  selector: 'fk-threejs-game',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './threejs-game.component.html',
  styleUrls: ['./threejs-game.component.scss'],
})
export class ThreeJsGameComponent implements AfterViewInit, OnDestroy {
  @ViewChild('c') private cRef!: ElementRef<HTMLCanvasElement>;
  @Input() keyWords: string[] = [];
  @Input() levelIndex = 0;
  @Input() topicSummary: string = '';

  private bus = inject(EventBusService);
  private cdr = inject(ChangeDetectorRef);

  readonly showClickPrompt = signal(true);
  readonly isLoading       = signal(true);
  readonly playerHp        = signal(100);
  readonly ammo            = signal(30);
  readonly keysCollected   = signal(0);
  readonly keysTotal       = signal(0);
  readonly levelWon        = signal(false);

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private ro!: ResizeObserver;
  private yaw = 0; private pitch = 0;
  private vel = new THREE.Vector3();
  private pos = new THREE.Vector3(0, 1.7, 0);
  private hp = 100; private ammoCount = 30;
  private shootCd = 0; private plocked = false;
  private gameOver = false; private wonSent = false; private ghostMoanTimer = 10; private wonTimeout: ReturnType<typeof setTimeout> | null = null;
  private snd!: SoundEngine;
  private paused = false;
  readonly isPaused = signal(false);
  private keys: Record<string, boolean> = {};
  private kd!: (e: KeyboardEvent) => void;
  private ku!: (e: KeyboardEvent) => void;
  private mm!: (e: MouseEvent) => void;
  private mc!: (e: MouseEvent) => void;
  private plChange!: () => void;
  private zombies: ZombieInstance[] = [];
  private keyPickups: KeyPickup[] = [];
  private ammoPacks: AmmoPack[] = [];
  private hpItems: HealthItem[] = [];
  private zombieGLBs: { grp: THREE.Group; clips: THREE.AnimationClip[] }[] = [];
  private muzzleFlash!: THREE.Mesh;
  private muzzleTimer = 0;
  private readonly ARENA = 18;
  private readonly PILLARS: {x:number;z:number}[] = [{x:7,z:7},{x:7,z:-7},{x:-7,z:7},{x:-7,z:-7},{x:0,z:10},{x:0,z:-10}];
  private readonly ZOMBIE_HP = 90;

  ngAfterViewInit(): void {
    const canvas = this.cRef.nativeElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setClearColor(0x2a2040);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.doResize();
    this.ro = new ResizeObserver(() => this.doResize());
    this.ro.observe(canvas.parentElement ?? canvas);
    this.buildScene();
    this.buildGun();
    this.loadModels().then(() => {
      this.isLoading.set(false); this.cdr.markForCheck();
      this.spawnKeys(); this.spawnPickups(); this.loop();
    });
    this.snd = new SoundEngine();
    this.addInputListeners();
  }

  private doResize(): void {
    const c = this.cRef.nativeElement;
    const w = c.clientWidth || innerWidth; const h = c.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.camera) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  }

  private buildScene(): void {
    const theme = this.levelIndex % 3;
    const themes = [
      { clear:0x1a0d20, fog:0x1a0d20, amb:0xffffff, floor:0x3a2060, wall:0x442266, g1:0x9966ff, g2:0x443366, l1:0xffdd88, l2:0x8866ff },
      { clear:0x1a0500, fog:0x200800, amb:0xff4400, floor:0x1a0500, wall:0x3a0a00, g1:0xff5500, g2:0x331100, l1:0xff2200, l2:0xff8800 },
      { clear:0x000d1a, fog:0x000d20, amb:0x4488ff, floor:0x0a0d1a, wall:0x0a1030, g1:0x0088ff, g2:0x002244, l1:0x00aaff, l2:0x88ddff },
    ];
    const t = themes[theme];
    this.renderer.setClearColor(t.clear);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(t.fog, 0.03);
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 80);
    this.camera.position.copy(this.pos);
    this.scene.add(this.camera);
    this.scene.add(new THREE.AmbientLight(t.amb, theme===1?1.5:0.9));
    const dir = new THREE.DirectionalLight(t.l2, 0.7); dir.position.set(5,20,8); dir.castShadow=true; this.scene.add(dir);
    [t.l1, t.l2, t.l1, t.l2, t.l1].forEach((col, i) => { const a=(i/5)*Math.PI*2; const pl=new THREE.PointLight(col,8,30); pl.position.set(Math.cos(a)*10,2,Math.sin(a)*10); this.scene.add(pl); });
    [[0,2.8,8],[0,2.8,-8],[8,2.8,0],[-8,2.8,0],[0,2.8,0]].forEach(([x,y,z]) => { const fl=new THREE.PointLight(t.l1,4,25); fl.position.set(x,y,z); this.scene.add(fl); });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(this.ARENA*2,this.ARENA*2), new THREE.MeshStandardMaterial({ color: t.floor, roughness: 0.9 }));
    floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; this.scene.add(floor);
    this.scene.add(new THREE.GridHelper(this.ARENA*2, 24, t.g1, t.g2));
    const wallMat = new THREE.MeshStandardMaterial({ color: t.wall, roughness: 0.8, emissive: t.wall, emissiveIntensity: 0.2 });
    const wallGeo = new THREE.BoxGeometry(this.ARENA*2, 4, 0.5);
    [[0,2,-this.ARENA,0],[0,2,this.ARENA,Math.PI],[-this.ARENA,2,0,Math.PI/2],[this.ARENA,2,0,-Math.PI/2]].forEach(([x,y,z,ry]) => { const w=new THREE.Mesh(wallGeo,wallMat); w.position.set(x,y,z); w.rotation.y=ry; w.receiveShadow=true; this.scene.add(w); });
    const pillarMat = new THREE.MeshStandardMaterial({ color: t.wall, roughness: 0.7, emissive: t.l1, emissiveIntensity: 0.3 });
    const pGeo = new THREE.CylinderGeometry(0.6,0.7,4.5,8);
    [[7,2.25,7],[7,2.25,-7],[-7,2.25,7],[-7,2.25,-7],[0,2.25,10],[0,2.25,-10]].forEach(([x,y,z]) => { const p=new THREE.Mesh(pGeo,pillarMat); p.position.set(x,y,z); p.castShadow=true; this.scene.add(p); });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(this.ARENA*2,this.ARENA*2), new THREE.MeshStandardMaterial({ color: t.fog, roughness: 1 }));
    ceiling.rotation.x=Math.PI/2; ceiling.position.y=3.8; this.scene.add(ceiling);
    const mfMat = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false });
    this.muzzleFlash = new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.3), mfMat);
    this.muzzleFlash.position.set(0.25,-0.3,-0.6); this.camera.add(this.muzzleFlash);
  }

  private buildGun(): void {
    const dark = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.9, roughness: 0.3 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x442200, roughness: 0.9 });
    const grp = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,0.4), dark); barrel.position.set(0,0,-0.2); grp.add(barrel);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1,0.12,0.25), dark); body.position.set(0,-0.02,0.05); grp.add(body);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08,0.14,0.08), wood); grip.position.set(0,-0.1,0.1); grp.add(grip);
    grp.position.set(0.25,-0.28,-0.5);
    this.camera.add(grp);
  }

  private async loadModels(): Promise<void> {
    const loader = new GLTFLoader();
    const urls = ['/assets/3d-models/characters/zombie-github/scene.gltf','/assets/3d-models/characters/zombie-github/scene.gltf','/assets/3d-models/characters/zombie-github/scene.gltf'];
    for (const url of urls) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gltf = await new Promise<any>((res,rej) => loader.load(url, res, undefined, rej));
        const grp = gltf.scene as THREE.Group;
        grp.scale.setScalar(1.0);
        grp.traverse((c: THREE.Object3D) => { if ((c as THREE.Mesh).isMesh) c.castShadow = true; });
        this.zombieGLBs.push({ grp, clips: gltf.animations as THREE.AnimationClip[] });
      } catch { /* skip */ }
    }
    if (this.zombieGLBs.length === 0) this.zombieGLBs.push({ grp: this.makeProceduralZombie(), clips: [] });
    this.spawnZombies();
    this.loadScarecrows();
  }

  private makeProceduralZombie(): THREE.Group {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x44aa44, roughness: 0.9 });
    const head  = new THREE.Mesh(new THREE.BoxGeometry(0.4,0.4,0.4),m); head.position.y=1.75; g.add(head);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.6,0.3),m); torso.position.y=1.2; g.add(torso);
    [[-.35,1.2,0],[.35,1.2,0]].forEach(([x,y,z]) => { const a=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.5,0.2),m); a.position.set(x,y,z); g.add(a); });
    [[-.14,0.6,0],[.14,0.6,0]].forEach(([x,y,z]) => { const l=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.6,0.22),m); l.position.set(x,y,z); g.add(l); });
    return g;
  }

  private spawnZombies(): void {
    const count = 3 + this.levelIndex;
    for (let i = 0; i < count; i++) {
      const modelIdx = this.levelIndex % this.zombieGLBs.length;
      const tmpl = this.zombieGLBs[modelIdx];
      const clone = SkeletonUtils.clone(tmpl.grp) as THREE.Group;
      let x=0, z=0;
      do { x=(Math.random()-.5)*(this.ARENA*1.7); z=(Math.random()-.5)*(this.ARENA*1.7); } while(Math.sqrt(x*x+z*z)<6);
      clone.scale.setScalar(1.0); clone.position.set(x,0,z); this.scene.add(clone);
      const mixer = new THREE.AnimationMixer(clone);
      const clips: Record<string,THREE.AnimationAction> = {};
      ['IDLE','WALK','ATK','DEAD'].forEach(n => { const cl=THREE.AnimationClip.findByName(tmpl.clips,n); if(cl) clips[n]=mixer.clipAction(cl); });
      if (clips['IDLE']) clips['IDLE'].play(); else if (clips['WALK']) clips['WALK'].play();
      const baseSpd = 0.7 + (this.levelIndex * 0.3) + Math.random() * 0.3;
      this.zombies.push({ group:clone, mixer, clips, state:'IDLE', hp:this.ZOMBIE_HP, attackTimer:0, deathTimer:0, speed:baseSpd });
    }
  }

  private spawnKeys(): void {
    const words = this.keyWords.length ? this.keyWords : ['FIND','ALL','KEYS','NOW'];
    this.keysTotal.set(words.length);
    words.forEach((word,i) => {
      const angle = (i/words.length)*Math.PI*2; const r = 6+(i%2)*3;
      const grp = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshStandardMaterial({ color:0xffd700, emissive:0xff9900, emissiveIntensity:2, metalness:0.9, roughness:0.1 }));
      gem.castShadow=true; grp.add(gem);
      grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.6,10,10), new THREE.MeshBasicMaterial({ color:0xffcc00, transparent:true, opacity:0.15, side:THREE.BackSide })));
      const pl = new THREE.PointLight(0xffaa00,2,4); grp.add(pl);
      grp.position.set(Math.cos(angle)*r,1.0,Math.sin(angle)*r);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (grp as any)['_phase']=i*1.1; this.scene.add(grp);
      this.keyPickups.push({ mesh:grp, word, collected:false });
    });
  }

  private spawnPickups(): void {
    for (let i=0;i<5;i++) { const a=(i/5)*Math.PI*2; const mesh=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.3,0.4), new THREE.MeshStandardMaterial({color:0xffcc00,emissive:0xaa8800,emissiveIntensity:0.5})); mesh.position.set(Math.cos(a)*10,0.15,Math.sin(a)*10); this.scene.add(mesh); this.ammoPacks.push({mesh,collected:false}); }
    const hpPositions = [[5,0,5],[-5,0,5],[5,0,-5],[-5,0,-5],[0,0,0]];
    hpPositions.forEach(([hx,,hz], hi) => {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.65,0.65,0.65), new THREE.MeshStandardMaterial({color:0xdd0000,emissive:0xff0000,emissiveIntensity:1.2,metalness:0.3,roughness:0.4})); grp.add(box);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.15,0.15), new THREE.MeshBasicMaterial({color:0xffffff})); crossH.position.set(0,0,0.34); grp.add(crossH);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.15,0.6,0.15), new THREE.MeshBasicMaterial({color:0xffffff})); crossV.position.set(0,0,0.34); grp.add(crossV);
      const pl = new THREE.PointLight(0xff2222, 2, 5); grp.add(pl);
      grp.position.set(hx, 0.5, hz);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (grp as any)['_phase'] = hi * 1.5;
      this.scene.add(grp);
      this.hpItems.push({ group: grp, collected: false, phase: hi * 1.5 });
    });
  }

  private addInputListeners(): void {
    const canvas = this.cRef.nativeElement;
    this.kd = (e:KeyboardEvent) => {
      this.keys[e.code]=true;
      if (this.sentencePuzzleOpen()) {
        e.preventDefault();
        if (e.code === 'Tab') { this.revealSentenceHint(); return; }
        if (e.code === 'Backspace' || e.key === 'Backspace') { this.removeSentenceWord(); return; }
        const num = parseInt(e.key);
        if (!isNaN(num) && num >= 1 && num <= 9) { const tile = this.sentenceWords().find((_w, i) => i + 1 === num && !_w.chosen); if (tile) this.selectSentenceWord(tile.uid); }
        return;
      }
      if (this.puzzleOpen()) {
        e.preventDefault();
        if (e.code === 'Tab') { this.revealHint(); return; }
        if (e.code === 'Backspace' || e.key === 'Backspace') { this.removeLetter(); return; }
        if (e.key && e.key.length === 1 && /[a-zA-Z]/.test(e.key)) this.typeLetterKey(e.key.toUpperCase());
        return;
      }
      if (e.code === 'KeyR') this.reload();
    };
    this.ku = (e:KeyboardEvent) => { this.keys[e.code]=false; };
    this.mm = (e:MouseEvent) => { if(!this.plocked)return; this.yaw-=e.movementX*0.0022; this.pitch-=e.movementY*0.0022; this.pitch=Math.max(-1.3,Math.min(1.3,this.pitch)); };
    this.mc = (e:MouseEvent) => { if(e.button===0)this.shoot(); };
    this.plChange = () => {
      const locked = document.pointerLockElement === canvas;
      if (locked) { this.plocked = true; this.paused = false; this.isPaused.set(false); this.showClickPrompt.set(false); }
      else { this.plocked = false; if (!this.gameOver && !this.wonSent) { this.paused = true; this.isPaused.set(true); } }
      this.cdr.markForCheck();
    };
    window.addEventListener('keydown',this.kd);
    window.addEventListener('keyup',this.ku);
    window.addEventListener('mousemove',this.mm);
    canvas.addEventListener('click',this.mc);
    document.addEventListener('pointerlockchange',this.plChange);
  }

  requestPointerLock(): void { this.cRef.nativeElement.requestPointerLock(); }
  resumeGame(): void { this.paused = false; this.isPaused.set(false); this.cRef.nativeElement.requestPointerLock(); this.cdr.markForCheck(); }

  private loop(): void {
    this.frameId=requestAnimationFrame(()=>this.loop());
    const dt=Math.min(this.clock.getDelta(),0.05);
    if (!this.gameOver && !this.paused) this.update(dt);
    if (this.sentenceTimerActive && this.sentencePuzzleOpen()) { const st = Math.max(0, this.puzzleTimer() - dt); this.puzzleTimer.set(st); if (st <= 0) { this.sentenceTimerActive = false; this.zombiesFrozen.set(false); this.cdr.markForCheck(); } }
    if (this.puzzleTimerActive) { const pt = Math.max(0, this.puzzleTimer() - dt); this.puzzleTimer.set(pt); if (pt <= 0) { this.puzzleTimerActive = false; this.zombiesFrozen.set(false); this.cdr.markForCheck(); } }
    this.renderer.render(this.scene,this.camera);
  }

  private update(dt: number): void {
    this.movePlayer(dt); this.tickZombies(dt); this.tickKeys(); this.tickPickups(); this.tickFinalBox();
    if(this.muzzleTimer>0){this.muzzleTimer-=dt;(this.muzzleFlash.material as THREE.MeshBasicMaterial).opacity=Math.max(0,this.muzzleTimer*8);}
    if(this.shootCd>0)this.shootCd-=dt;
    if(!this.gameOver&&!this.wonSent){this.ghostMoanTimer-=dt;if(this.ghostMoanTimer<=0){this.ghostMoanTimer=10;this.snd?.ghostMoan();}}
    if(this.reloadTimer>0){this.reloadTimer-=dt;if(this.reloadTimer<=0){this.ammoCount=30;this.ammo.set(30);this.isReloading.set(false);this.cdr.markForCheck();}}
  }

  private movePlayer(dt: number): void {
    const A=this.ARENA-0.5;
    this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'));
    const fwd  = new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    const rght = new THREE.Vector3( Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const spd  = (this.keys['ShiftLeft']||this.keys['ShiftRight'])?7:4.5;
    const mv   = new THREE.Vector3();
    if(this.keys['KeyW']   ||this.keys['ArrowUp'])    mv.addScaledVector(fwd, 1);
    if(this.keys['KeyS']   ||this.keys['ArrowDown'])  mv.addScaledVector(fwd,-1);
    if(this.keys['KeyA']   ||this.keys['ArrowLeft'])  mv.addScaledVector(rght,-1);
    if(this.keys['KeyD']   ||this.keys['ArrowRight']) mv.addScaledVector(rght, 1);
    if(mv.lengthSq()>0)mv.normalize().multiplyScalar(spd*dt);
    this.pos.add(mv);
    this.pos.x=THREE.MathUtils.clamp(this.pos.x,-A,A);
    this.pos.z=THREE.MathUtils.clamp(this.pos.z,-A,A);
    this.pos.y=1.7+Math.sin(Date.now()*0.008)*(mv.lengthSq()>0?0.04:0);
    this.camera.position.copy(this.pos);
  }

  private reloadTimer = 0;
  readonly isReloading = signal(false);
  readonly puzzleOpen      = signal(false);
  readonly puzzleWord      = signal('');
  readonly puzzleLetters   = signal<{char:string;used:boolean;uid:number}[]>([]);
  readonly playerAnswer    = signal('');
  readonly puzzleTimer     = signal(30);
  readonly zombiesFrozen   = signal(false);
  readonly showHint = signal(false);
  readonly hintUsed = signal(false);
  private hintTimeout: ReturnType<typeof setTimeout> | null = null;
  readonly finalBoxVisible      = signal(false);
  readonly sentencePuzzleOpen   = signal(false);
  readonly sentenceWords        = signal<{word:string;uid:number;chosen:boolean}[]>([]);
  readonly sentenceAnswer       = signal<string[]>([]);
  readonly sentenceHintVisible  = signal(false);
  readonly sentenceHintUsed     = signal(false);
  sentenceCorrect: string[] = [];
  private sentenceTimerActive   = false;
  private sentenceHintTimeout: ReturnType<typeof setTimeout> | null = null;
  private finalBoxMesh: THREE.Group | null = null;
  private activePuzzleKey: KeyPickup | null = null;
  private puzzleTimerActive = false;
  private skipPauseOnce = false;

  private reload(): void { if(this.reloadTimer>0||this.gameOver)return; this.reloadTimer=2.0; this.isReloading.set(true); this.cdr.markForCheck(); }

  private shoot(): void {
    if(!this.plocked||this.gameOver)return;
    if(this.ammoCount<=0||this.shootCd>0)return;
    this.ammoCount--; this.ammo.set(this.ammoCount); this.shootCd=0.25;
    this.muzzleTimer=0.07; this.snd?.gunshot(); (this.muzzleFlash.material as THREE.MeshBasicMaterial).opacity=1;
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0,0),this.camera);
    const objects=this.zombies.filter(z=>z.state!=='DEAD').map(z=>z.group);
    const hits=ray.intersectObjects(objects,true);
    if(hits.length>0){
      let obj:THREE.Object3D|null=hits[0].object;
      while(obj&&obj.parent!==this.scene)obj=obj.parent;
      const z=this.zombies.find(z=>z.group===obj);
      if(z&&z.state!=='DEAD'){z.hp-=34;this.spawnHit(hits[0].point);if(z.hp<=0)this.killZombie(z);}
    }
    this.cdr.markForCheck();
  }

  private spawnHit(pos: THREE.Vector3): void {
    const count = 16;
    const drops: { mesh: THREE.Mesh; vy: number; life: number }[] = [];
    for (let i = 0; i < count; i++) {
      const size = 0.04 + Math.random() * 0.08;
      const mat = new THREE.MeshBasicMaterial({ color: 0x880000, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 4, 4), mat);
      mesh.position.set(pos.x+(Math.random()-.5)*.8, pos.y+Math.random()*.4, pos.z+(Math.random()-.5)*.8);
      this.scene.add(mesh);
      drops.push({ mesh, vy: 1.5+Math.random()*2.5, life: 0 });
    }
    const anim = () => {
      let alive = false;
      for (const d of drops) { d.life += 0.05; d.vy -= 9 * 0.05; d.mesh.position.y = Math.max(0.02, d.mesh.position.y + d.vy * 0.05); (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - d.life * 0.65); if (d.life < 1.5) alive = true; }
      if (alive) requestAnimationFrame(anim);
      else drops.forEach(d => this.scene.remove(d.mesh));
    };
    anim();
  }

  private tickZombies(dt: number): void {
    if (this.zombiesFrozen()) { for (const zf of this.zombies) { zf.mixer.update(0); } return; }
    for(const z of this.zombies){
      z.mixer.update(dt);
      if(z.state==='DEAD'){z.deathTimer-=dt;if(z.deathTimer<=0){this.scene.remove(z.group);this.respawnZombie(z);}continue;}
      const dx2=z.group.position.x-this.pos.x; const dz2=z.group.position.z-this.pos.z; const dist=Math.sqrt(dx2*dx2+dz2*dz2);
      z.group.lookAt(this.pos.x,z.group.position.y,this.pos.z);
      if(dist<1.5){
        this.setZState(z,'ATK');
        z.attackTimer-=dt;
        if(z.attackTimer<=0){z.attackTimer=1.0;this.hp=Math.max(0,this.hp-15);this.playerHp.set(this.hp);this.cdr.markForCheck();if(this.hp<=0)this.die();}
      }else if(dist<16){
        this.setZState(z,'WALK');
        const dir=new THREE.Vector3().subVectors(this.pos,z.group.position).setY(0).normalize();
        z.group.position.addScaledVector(dir,z.speed*dt);
        for(const pil of this.PILLARS){const zdx=z.group.position.x-pil.x; const zdz=z.group.position.z-pil.z; const zd=Math.sqrt(zdx*zdx+zdz*zdz); if(zd<1.1&&zd>0.001){const zp=(1.1-zd)/zd;z.group.position.x+=zdx*zp;z.group.position.z+=zdz*zp;}}
      }else{this.setZState(z,'IDLE');}
    }
  }

  private setZState(z: ZombieInstance, state: ZombieState): void {
    if(z.state===state)return;
    z.state=state;
    Object.values(z.clips).forEach((a: THREE.AnimationAction)=>a.stop());
    if(z.clips[state.toUpperCase()]||z.clips[state])(z.clips[state.toUpperCase()]||z.clips[state]).reset().play();
  }

  private killZombie(z: ZombieInstance): void {
    z.hp=0; this.setZState(z,'DEAD');
    z.deathTimer=z.clips['DEAD']?z.clips['DEAD'].getClip().duration+0.5:2;
    this.bus.emit('OnZombieKilled','10');
  }

  private tickKeys(): void {
    const t=performance.now()*0.001;
    for(const k of this.keyPickups){
      if(k.collected)continue;
      k.mesh.position.y=1.0+Math.sin(t*2+(k.mesh as any)['_phase'])*0.25;
      k.mesh.rotation.y+=0.03;
      if(this.pos.distanceTo(k.mesh.position)<1.4 && !this.puzzleOpen()) this.openLetterPuzzle(k.word, k);
    }
    for(const h of this.hpItems){
      if(h.collected)continue;
      if(this.pos.distanceTo(h.group.position)<1.4){
        h.collected=true; this.scene.remove(h.group);
        this.hp=Math.min(100,this.hp+25); this.playerHp.set(this.hp); this.cdr.markForCheck();
        setTimeout(()=>{h.collected=false;this.scene.add(h.group);},15000);
      }
    }
  }

  private tickFinalBox(): void {
    if (!this.finalBoxMesh || this.sentencePuzzleOpen()) return;
    const t = performance.now()*0.001;
    this.finalBoxMesh.rotation.y += 0.02;
    this.finalBoxMesh.position.y = 0.8 + Math.sin(t*1.5)*0.2;
    if (this.pos.distanceTo(this.finalBoxMesh.position) < 2.0) this.openSentencePuzzle();
  }

  private tickPickups(): void {
    for(const a of this.ammoPacks){
      if(a.collected)continue;
      if(this.pos.distanceTo(a.mesh.position)<1.2){
        a.collected=true; this.scene.remove(a.mesh);
        this.ammoCount=Math.min(60,this.ammoCount+15); this.ammo.set(this.ammoCount); this.cdr.markForCheck();
        setTimeout(()=>{a.collected=false;this.scene.add(a.mesh);},8000);
      }
    }
  }

  private die(): void { this.gameOver=true; this.bus.emit('OnPlayerDied',''); if(document.pointerLockElement)document.exitPointerLock(); }

  openLetterPuzzle(word: string, key: KeyPickup): void {
    this.activePuzzleKey = key;
    this.puzzleWord.set(word.toUpperCase());
    this.puzzleTimer.set(30);
    this.zombiesFrozen.set(true);
    this.puzzleTimerActive = true;
    this.playerAnswer.set('');
    this.showHint.set(false);
    this.hintUsed.set(false);
    if (this.hintTimeout) { clearTimeout(this.hintTimeout); this.hintTimeout = null; }
    const letters = word.toUpperCase().split('').map((ch, i) => ({ char: ch, used: false, uid: i }));
    for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
    this.puzzleLetters.set([...letters]);
    this.puzzleOpen.set(true);
    this.cdr.markForCheck();
  }

  typeLetterKey(key: string): void {
    const letters = [...this.puzzleLetters()];
    const tile = letters.find(l => l.char === key && !l.used);
    if (!tile) return;
    tile.used = true;
    this.puzzleLetters.set(letters);
    const ans = this.playerAnswer() + key;
    this.playerAnswer.set(ans);
    if (ans.length === this.puzzleWord().length) {
      if (ans === this.puzzleWord()) { this.solvePuzzle(); }
      else { setTimeout(() => { this.puzzleLetters.set(this.puzzleLetters().map(l=>({...l,used:false}))); this.playerAnswer.set(''); this.cdr.markForCheck(); }, 600); }
      this.cdr.markForCheck();
    }
  }

  typeLetter(uid: number): void {
    const letters = [...this.puzzleLetters()];
    const tile = letters.find(l => l.uid === uid && !l.used);
    if (!tile) return;
    tile.used = true;
    this.puzzleLetters.set(letters);
    const ans = this.playerAnswer() + tile.char;
    this.playerAnswer.set(ans);
    if (ans.length === this.puzzleWord().length) {
      if (ans === this.puzzleWord()) { this.solvePuzzle(); }
      else { setTimeout(() => { this.puzzleLetters.set(this.puzzleLetters().map(l => ({ ...l, used: false }))); this.playerAnswer.set(''); this.cdr.markForCheck(); }, 600); }
      this.cdr.markForCheck();
    }
  }

  removeLetter(): void {
    const ans = this.playerAnswer();
    if (!ans.length) return;
    const removed = ans[ans.length - 1];
    const letters = [...this.puzzleLetters()];
    for (let i = letters.length - 1; i >= 0; i--) { if (letters[i].used && letters[i].char === removed) { letters[i].used = false; break; } }
    this.puzzleLetters.set(letters);
    this.playerAnswer.set(ans.slice(0, -1));
    this.cdr.markForCheck();
  }

  private solvePuzzle(): void {
    if (!this.activePuzzleKey) return;
    const key = this.activePuzzleKey;
    key.collected = true;
    this.scene.remove(key.mesh);
    this.puzzleOpen.set(false);
    this.puzzleTimerActive = false;
    this.zombiesFrozen.set(false);
    this.activePuzzleKey = null;
    const cnt = this.keysCollected() + 1;
    this.keysCollected.set(cnt);
    this.bus.emit('OnKeyFound', key.word);
    this.cdr.markForCheck();
    if (cnt >= this.keysTotal() && !this.wonSent) setTimeout(() => this.spawnFinalTerminal(), 500);
    setTimeout(() => { if (!this.wonSent && !this.gameOver) this.cRef.nativeElement.requestPointerLock(); }, 300);
  }

  puzzleTimerDisplay(): number { return Math.ceil(this.puzzleTimer()); }
  getSentenceSlots(): number[] { return Array(Math.max(0, this.sentenceCorrect.length - this.sentenceAnswer().length)).fill(0); }
  getEmptySlots(): number[] { return Array(Math.max(0, this.puzzleWord().length - this.playerAnswer().length)).fill(0); }

  revealHint(): void {
    if (this.hintUsed()) return;
    this.hintUsed.set(true); this.showHint.set(true); this.cdr.markForCheck();
    this.hintTimeout = setTimeout(() => { this.showHint.set(false); this.cdr.markForCheck(); }, 4000);
  }

  private spawnFinalTerminal(): void {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4,1.6,1.4), new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00aa88, emissiveIntensity: 1.5, metalness: 0.8, roughness: 0.2 })); body.castShadow = true; grp.add(body);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.8,0.15,0.1), new THREE.MeshBasicMaterial({ color: 0xffffff })); cv.position.set(0,0,0.76); grp.add(cv);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.15,0.8,0.1), new THREE.MeshBasicMaterial({ color: 0xffffff })); ch.position.set(0,0,0.76); grp.add(ch);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1,12,12), new THREE.MeshBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.1, side: THREE.BackSide })); grp.add(halo);
    const pl = new THREE.PointLight(0x00ffcc, 4, 8); grp.add(pl);
    grp.position.set(0, 0.8, 0);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (grp as any)['_phase'] = 0;
    this.scene.add(grp);
    this.finalBoxMesh = grp;
    this.finalBoxVisible.set(true);
    this.cdr.markForCheck();
  }

  private openSentencePuzzle(): void {
    if (!this.topicSummary) return;
    const words = this.topicSummary.trim().split(/\s+/).filter((w: string) => w.length > 0);
    this.sentenceCorrect = words;
    const shuffled = [...words.map((w: string, i: number) => ({ word: w, uid: i, chosen: false }))];
    for (let i = shuffled.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]; }
    this.sentenceWords.set(shuffled);
    this.sentenceAnswer.set([]);
    this.sentenceHintVisible.set(false); this.sentenceHintUsed.set(false);
    if (this.sentenceHintTimeout) { clearTimeout(this.sentenceHintTimeout); this.sentenceHintTimeout = null; }
    this.puzzleTimer.set(45); this.sentenceTimerActive = true; this.zombiesFrozen.set(true); this.sentencePuzzleOpen.set(true); this.cdr.markForCheck();
  }

  selectSentenceWord(uid: number): void {
    const words = [...this.sentenceWords()];
    const tile = words.find(w => w.uid === uid && !w.chosen);
    if (!tile) return;
    tile.chosen = true;
    this.sentenceWords.set(words);
    const ans = [...this.sentenceAnswer(), tile.word];
    this.sentenceAnswer.set(ans);
    if (ans.length === this.sentenceCorrect.length) {
      const correct = ans.join(' ') === this.sentenceCorrect.join(' ');
      if (correct) { this.solveSentencePuzzle(); }
      else { setTimeout(() => { this.sentenceWords.set(this.sentenceWords().map(w => ({...w, chosen: false}))); this.sentenceAnswer.set([]); this.cdr.markForCheck(); }, 700); }
      this.cdr.markForCheck();
    }
  }

  removeSentenceWord(): void {
    const ans = this.sentenceAnswer();
    if (!ans.length) return;
    const removed = ans[ans.length-1];
    const words = [...this.sentenceWords()];
    for (let i = words.length-1; i >= 0; i--) { if (words[i].chosen && words[i].word === removed) { words[i].chosen = false; break; } }
    this.sentenceWords.set(words); this.sentenceAnswer.set(ans.slice(0,-1)); this.cdr.markForCheck();
  }

  revealSentenceHint(): void {
    if (this.sentenceHintUsed()) return;
    this.sentenceHintUsed.set(true); this.sentenceHintVisible.set(true); this.cdr.markForCheck();
    this.sentenceHintTimeout = setTimeout(() => { this.sentenceHintVisible.set(false); this.cdr.markForCheck(); }, 5000);
  }

  private solveSentencePuzzle(): void {
    this.sentencePuzzleOpen.set(false); this.sentenceTimerActive = false; this.zombiesFrozen.set(false);
    if (this.finalBoxMesh) { this.scene.remove(this.finalBoxMesh); this.finalBoxMesh = null; }
    this.finalBoxVisible.set(false);
    this.wonSent = true;
    if (document.pointerLockElement) document.exitPointerLock();
    this.wonTimeout = setTimeout(() => this.bus.emit('OnLevelComplete', ''), 1200);
    this.cdr.markForCheck();
  }

  exitLevel(): void { this.gameOver = true; this.bus.emit('OnExitLevel', ''); }
  restartGame(): void { window.location.reload(); }

  private respawnZombie(dead: ZombieInstance): void {
    const idx = this.zombies.indexOf(dead);
    if (idx !== -1) this.zombies.splice(idx, 1);
    setTimeout(() => {
      if (this.gameOver) return;
      const tmpl = this.zombieGLBs[Math.floor(Math.random() * this.zombieGLBs.length)];
      const clone = SkeletonUtils.clone(tmpl.grp) as THREE.Group;
      clone.scale.setScalar(1.0);
      let rx = 0; let rz = 0;
      do { rx=(Math.random()-.5)*(this.ARENA*1.7); rz=(Math.random()-.5)*(this.ARENA*1.7); } while(Math.sqrt(rx*rx+rz*rz)<6);
      clone.position.set(rx,0,rz); this.scene.add(clone);
      const mixer2 = new THREE.AnimationMixer(clone);
      const clips2: Record<string, THREE.AnimationAction> = {};
      ['IDLE','WALK','ATK','DEAD'].forEach(n => { const cl2=THREE.AnimationClip.findByName(tmpl.clips,n); if(cl2) clips2[n]=mixer2.clipAction(cl2); });
      if (clips2['IDLE']) clips2['IDLE'].play();
      const spd = 0.7 + (this.levelIndex * 0.3) + Math.random() * 0.3;
      this.zombies.push({ group:clone, mixer:mixer2, clips:clips2, state:'IDLE', hp:this.ZOMBIE_HP, attackTimer:0, deathTimer:0, speed:spd });
    }, 3000);
  }

  private async loadScarecrows(): Promise<void> {
    const positions: [number, number, number, number][] = [[9,0,9,Math.PI*1.25],[-9,0,9,Math.PI*0.75],[9,0,-9,Math.PI*1.75],[-9,0,-9,Math.PI*0.25],[13,0,0,Math.PI],[0,0,13,Math.PI*0.5]];
    const wood    = new THREE.MeshStandardMaterial({ color: 0x5a3010, roughness: 0.9 });
    const pumpkin = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff4400, emissiveIntensity: 1.5, roughness: 0.5 });
    const eye     = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const cloth   = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.95 });
    positions.forEach(([x, _y, z, ry]) => {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,2.6,6), wood); pole.position.y = 1.3; grp.add(pole);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.8,6), wood); arm.rotation.z = Math.PI/2; arm.position.y = 2.0; grp.add(arm);
      const bodyM = new THREE.Mesh(new THREE.ConeGeometry(0.5,1.2,8), cloth); bodyM.position.y = 1.1; grp.add(bodyM);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42,10,8), pumpkin); head.scale.set(1,0.85,1); head.position.y = 2.72; grp.add(head);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07,6,6), eye); eyeL.position.set(-0.14,2.76,0.4); grp.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.07,6,6), eye); eyeR.position.set(0.14,2.76,0.4); grp.add(eyeR);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52,0.52,0.06,10), cloth); brim.position.y = 3.1; grp.add(brim);
      const topHat = new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,0.55,10), cloth); topHat.position.y = 3.4; grp.add(topHat);
      const pl = new THREE.PointLight(0xff6600,3,7); pl.position.set(0,2,0); grp.add(pl);
      grp.position.set(x,0,z); grp.rotation.y = ry; grp.castShadow = true; this.scene.add(grp);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown',this.kd);
    window.removeEventListener('keyup',this.ku);
    window.removeEventListener('mousemove',this.mm);
    this.cRef?.nativeElement.removeEventListener('click',this.mc);
    document.removeEventListener('pointerlockchange',this.plChange);
    if(document.pointerLockElement)document.exitPointerLock();
    if(this.wonTimeout)clearTimeout(this.wonTimeout);
    this.ro?.disconnect();
    this.renderer?.dispose();
    this.scene?.traverse(o=>{ if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach((m:THREE.Material)=>m.dispose());} });
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ghostMoanCd = 0;

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
    return this.ctx!;
  }

  ghostMoan(): void {
    try {
      const now = performance.now();
      if (now - this.ghostMoanCd < 1000) return;
      this.ghostMoanCd = now;
      const ctx = this.getCtx(); const t = ctx.currentTime;
      const o1 = ctx.createOscillator(); o1.type = 'sine';
      o1.frequency.setValueAtTime(400, t); o1.frequency.linearRampToValueAtTime(800, t+0.5); o1.frequency.linearRampToValueAtTime(500, t+1.0); o1.frequency.linearRampToValueAtTime(700, t+1.5); o1.frequency.exponentialRampToValueAtTime(300, t+2.2);
      const lfo1 = ctx.createOscillator(); lfo1.frequency.value = 6;
      const lG1 = ctx.createGain(); lG1.gain.value = 20; lfo1.connect(lG1); lG1.connect(o1.frequency);
      const g1 = ctx.createGain(); g1.gain.setValueAtTime(0, t); g1.gain.linearRampToValueAtTime(0.15, t+0.2); g1.gain.linearRampToValueAtTime(0.1, t+1.5); g1.gain.exponentialRampToValueAtTime(0.001, t+2.3);
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(180, t); o2.frequency.linearRampToValueAtTime(260, t+0.8); o2.frequency.exponentialRampToValueAtTime(140, t+2.0);
      const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 4.5;
      const lG2 = ctx.createGain(); lG2.gain.value = 12; lfo2.connect(lG2); lG2.connect(o2.frequency);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(0.08, t+0.3); g2.gain.exponentialRampToValueAtTime(0.001, t+2.1);
      const dist = ctx.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i - 128) / 28); dist.curve = cv;
      const hpf = ctx.createBiquadFilter(); hpf.type = 'highpass'; hpf.frequency.value = 180;
      const delay = ctx.createDelay(1); delay.delayTime.value = 0.28;
      const fb = ctx.createGain(); fb.gain.value = 0.35; delay.connect(fb); fb.connect(delay);
      const wet = ctx.createGain(); wet.gain.value = 0.4;
      o1.connect(hpf); hpf.connect(g1); o2.connect(dist); dist.connect(g2);
      g1.connect(ctx.destination); g1.connect(delay); g2.connect(ctx.destination); g2.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
      lfo1.start(t); o1.start(t); lfo1.stop(t+2.4); o1.stop(t+2.4);
      lfo2.start(t); o2.start(t); lfo2.stop(t+2.2); o2.stop(t+2.2);
    } catch {}
  }

  gunshot(): void {
    try {
      const ctx = this.getCtx(); const t = ctx.currentTime;
      const buf = ctx.createBuffer(1, ctx.sampleRate*0.1, ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*0.012));
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 2200; filt.Q.value = 0.8;
      const gain = ctx.createGain(); gain.gain.setValueAtTime(0.8,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.1);
      src.connect(filt); filt.connect(gain); gain.connect(ctx.destination); src.start(t); src.stop(t+0.1);
      const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(100,t); osc.frequency.exponentialRampToValueAtTime(28,t+0.08);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.6,t); g2.gain.exponentialRampToValueAtTime(0.001,t+0.08);
      osc.connect(g2); g2.connect(ctx.destination); osc.start(t); osc.stop(t+0.08);
    } catch {}
  }
}
