import * as THREE from "three";
import { Audio8 } from "./audio";
import { Kind, SHIP_UNLOCK, makeEnemy, makeShip, part, setFlash, toon } from "./models";

export type Phase = "menu" | "playing" | "paused" | "over";
export interface Hud {
  phase: Phase;
  score: number;
  best: number;
  level: number;
  hp: number;
  bombs: number;
  combo: number;
  progress: number;
  boss: number | null;
  triple: number;
  shield: number;
  wing: number;
  rapid: number;
  slow: number;
  score2: number;
  banner: string;
  muted: boolean;
  theme: string;
  bosses: number;
  ship: number;
}

// Each wave repaints the whole universe: sky bands, fog, grid, stars, planets and enemy liveries.
interface ThemeDef {
  name: string;
  sky: string[];
  fog: number;
  grid: number;
  stars: number;
  e: [number, number, number];
}
const THEMES: ThemeDef[] = [
  { name: "SYNTH CITY", sky: ["#12042e", "#1a0640", "#260a5c", "#35107a", "#4a189e", "#5f22b8", "#7a2fd0", "#4a189e", "#260a5c"], fog: 0x260a5c, grid: 0xb04dff, stars: 0xd6ecff, e: [0x9dff57, 0xff8a2a, 0xff3d7a] },
  { name: "NEON REEF", sky: ["#021a26", "#03303f", "#054a5c", "#076a7d", "#0a8a9e", "#0fb0c2", "#17d4e2", "#0a8a9e", "#054a5c"], fog: 0x054a5c, grid: 0x2affd8, stars: 0xc8fff4, e: [0x4de8ff, 0xffe14a, 0xff6aa0] },
  { name: "MAGMA BELT", sky: ["#1f0505", "#330808", "#4d0d0c", "#6b1410", "#8f1d14", "#b32a18", "#d63d1e", "#8f1d14", "#4d0d0c"], fog: 0x4d0d0c, grid: 0xff7a2a, stars: 0xffe0b0, e: [0xffc53f, 0xff3d5a, 0x9dff57] },
  { name: "TOXIC VOID", sky: ["#031a0d", "#062e16", "#0a4520", "#0f5f2c", "#157a38", "#1c9a46", "#24bc54", "#157a38", "#0a4520"], fog: 0x0a4520, grid: 0x7aff5a, stars: 0xe2ffd0, e: [0xc8ff2f, 0xff8a2a, 0xd68bff] },
  { name: "ICE FIELD", sky: ["#04122e", "#0a2148", "#123468", "#1a4684", "#245aa2", "#2f74c4", "#3f8ee0", "#245aa2", "#123468"], fog: 0x123468, grid: 0x7ad4ff, stars: 0xf2faff, e: [0xb8f8ff, 0xff6aa0, 0xffe14a] },
  { name: "SOLAR STORM", sky: ["#260603", "#40100a", "#5c1a0c", "#7d2610", "#a03414", "#cc451a", "#f25c20", "#a03414", "#5c1a0c"], fog: 0x5c1a0c, grid: 0xffd23f, stars: 0xfff4cc, e: [0xffe95a, 0xff4d7a, 0x4de8ff] },
  { name: "ULTRAVIOLET", sky: ["#1a032e", "#2c074b", "#3d0b66", "#521185", "#6a18a8", "#8522cc", "#a83af0", "#6a18a8", "#3d0b66"], fog: 0x3d0b66, grid: 0xe86bff, stars: 0xf6e2ff, e: [0xff6bf0, 0x7afff0, 0xffc53f] },
  { name: "DEEP SPACE", sky: ["#02061a", "#04103a", "#071a52", "#0a256e", "#0f338c", "#1545b0", "#1b5ad4", "#0f338c", "#071a52"], fog: 0x071a52, grid: 0x5a9bff, stars: 0xdceaff, e: [0x5aff8a, 0xff3d7a, 0xffe14a] },
];

// Real-universe planet types: each has its own base colour, surface patches and features.
type PlanetKind = "saturn" | "jupiter" | "earth" | "neptune" | "uranus" | "venus" | "mars" | "mercury" | "ocean" | "forest" | "crystal" | "ember";
const PLANET_KINDS: PlanetKind[] = ["saturn", "jupiter", "earth", "neptune", "uranus", "venus", "mars", "mercury", "ocean", "forest", "crystal", "ember"];
const PLANET_BASE: Record<PlanetKind, number> = {
  saturn: 0xffd9a0, jupiter: 0xffb37a, earth: 0x2e7bff, neptune: 0x3a5bff, uranus: 0x9fe8e0,
  venus: 0xffc53f, mars: 0xff5a3c, mercury: 0x9a93a8, ocean: 0x1fb6c9, forest: 0x2f9e44,
  crystal: 0x9b5cff, ember: 0xff3d6e,
};
const PLANET_PATCHES: Record<PlanetKind, number[]> = {
  saturn: [0xffe9c2, 0xffc53f, 0xffffff],
  jupiter: [0xffe9c2, 0xff8a5a, 0xffffff, 0xff5a3c],
  earth: [0x3ddc5a, 0x2f9e44, 0xffffff, 0xffe14a],
  neptune: [0xffffff, 0x6dfff0, 0x1fb6c9],
  uranus: [0xffffff, 0x35e0c8],
  venus: [0xff8a3c, 0xffe14a, 0xff5a3c],
  mars: [0xff8a5a, 0x8a3a2a, 0xffd9a8],
  mercury: [0x5c5568, 0x3a3544, 0xcac2d8],
  ocean: [0x3ddc5a, 0x35e0c8, 0xffffff],
  forest: [0x1fb6c9, 0xb8ff6a, 0xffe14a],
  crystal: [0x6dfff0, 0xff4fd8, 0xffffff],
  ember: [0xffb020, 0xff5a3c, 0xffe14a],
};
const PLANET_RINGED = new Set<PlanetKind>(["saturn", "uranus", "crystal"]);
const PLANET_BANDED = new Set<PlanetKind>(["jupiter", "saturn", "venus"]);

interface Enemy {
  kind: Kind;
  obj: THREE.Group;
  hp: number;
  max: number;
  r: number;
  vz: number;
  t: number;
  bx: number;
  by: number;
  fire: number;
  flash: number;
  fired: boolean;
  col: number;
  preview: boolean;
  lit: boolean;
  station: number; // depth where it stops to dogfight
  stay: number; // seconds before it dives at you
  move: number;
  burst: number;
  burstT: number;
  dodge: THREE.Vector2;
  dodgeCd: number;
  summons: number;
  wig: THREE.Object3D[];
}
interface Shot { mesh: THREE.Mesh; v: THREE.Vector3; life: number }
interface Pickup { obj: THREE.Group; type: "heal" | "triple" | "bomb" | "shield" | "wing" | "rapid" | "slow" | "score"; life: number }
interface Bit { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number; color: THREE.Color }

const MAX_HP = 5;
const MAX_BITS = 500;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  private audio = new Audio8();
  private playerGroup = new THREE.Group();
  private ships: { group: THREE.Group; flame: THREE.Mesh }[] = [];
  private shipIdx = 0;
  private bosses = 0;
  private reticle: THREE.Group;
  private shieldBubble: THREE.Group;
  private wingPods: THREE.Group;
  private up1: THREE.Group;
  private up2: THREE.Group;
  private up3: THREE.Group;
  private playerMats: { m: THREE.MeshToonMaterial; role: number }[] = [];
  private playerTgts: THREE.Color[] = [];
  private enemies: Enemy[] = [];
  private shots: Shot[] = [];
  private foeShots: Shot[] = [];
  private pickups: Pickup[] = [];
  private bits: Bit[] = [];
  private bitMesh: THREE.InstancedMesh;
  private stars: THREE.LineSegments;
  private starMat: THREE.LineBasicMaterial;
  private gridMat: THREE.MeshBasicMaterial;
  private rings: THREE.Mesh[] = [];
  private planets: THREE.Object3D[] = [];
  private planetMats: { m: THREE.MeshToonMaterial; pi: number }[] = [];
  private planetTgts: THREE.Color[] = [];
  private planetSpeeds: number[] = [];
  private planetDrift: THREE.Vector2[] = [];
  private planetSpin: number[] = [];
  private shotGeo = new THREE.BoxGeometry(0.16, 0.16, 1.5);
  private shotMat = new THREE.MeshBasicMaterial({ color: 0x6dfff0 });
  private foeGeo = new THREE.OctahedronGeometry(0.42);
  private foeMat = new THREE.MeshBasicMaterial({ color: 0xff4fd8 });
  private dummy = new THREE.Object3D();

  // theme transition state
  private skyCanvas = document.createElement("canvas");
  private skyCtx: CanvasRenderingContext2D;
  private skyTex!: THREE.CanvasTexture;
  private bandsCur: THREE.Color[] = [];
  private bandsFrom: THREE.Color[] = [];
  private bandsTgt: THREE.Color[] = [];
  private skyDots: { x: number; y: number; c: number }[] = [];
  private skyT = 1;
  private fogTgt = new THREE.Color(0x1c0f4a);
  private gridTgt = new THREE.Color(0x8b3fe0);
  private starTgt = new THREE.Color(0xcfe4ff);
  private themeName = THEMES[0].name;

  private raf = 0;
  private last = 0;
  private time = 0;
  private keys = new Set<string>();
  private pos = new THREE.Vector2(0, -1);
  private target = new THREE.Vector2(0, -1);
  private vel = new THREE.Vector2();
  private shipVel = new THREE.Vector2();
  private touch: { id: number } | null = null;
  private bounds = new THREE.Vector2(9, 4.8);
  private wakeLock: WakeLockSentinel | null = null;
  private cooldown = 0;
  private shake = 0;
  private invuln = 0;
  private toSpawn = 0;
  private quota = 0;
  private spawnTimer = 0;
  private levelDelay = 0;
  private bannerTime = 0;
  private comboTime = 0;
  private hudKey = "";
  private state: Hud = {
    phase: "menu", score: 0, best: 0, level: 1, hp: MAX_HP, bombs: 2,
    combo: 0, progress: 0, boss: null, triple: 0, shield: 0, wing: 0, rapid: 0, slow: 0, score2: 0, banner: "", muted: false, theme: THEMES[0].name, bosses: 0, ship: 0,
  };
  private cleanup: (() => void)[] = [];

  constructor(
    private host: HTMLElement,
    private fx: HTMLElement,
    private onHud: (h: Hud) => void,
  ) {
    try {
      this.state.best = Number(localStorage.getItem("starpunch-best")) || 0;
      this.bosses = Number(localStorage.getItem("starpunch-bosses")) || 0;
      const saved = Number(localStorage.getItem("starpunch-ship")) || 0;
      this.shipIdx = saved >= 0 && saved < 5 && this.bosses >= SHIP_UNLOCK[saved] ? saved : 0;
      this.state.bosses = this.bosses;
      this.state.ship = this.shipIdx;
    } catch { /* storage unavailable */ }

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(1);
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "width:100%;height:100%;display:block;image-rendering:pixelated";
    host.appendChild(canvas);

    this.skyCtx = this.skyCanvas.getContext("2d")!;
    this.initSky(THEMES[0]);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.Fog(THEMES[0].fog, 80, 155);
    this.scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a2a9a, 1.7), new THREE.AmbientLight(0xffffff, 0.3));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.9);
    sun.position.set(5, 8, 7);
    for (let i = 0; i < 5; i++) {
      const sh = makeShip(i);
      sh.group.visible = i === this.shipIdx;
      this.ships.push(sh);
      this.playerGroup.add(sh.group);
    }
    this.scene.add(sun, this.playerGroup);
    const glow = new THREE.PointLight(0x6dfff0, 1.4, 14);
    glow.position.set(0, 0.5, 2.5);
    this.playerGroup.add(glow);

    // blue translucent shield: fill + visible wireframe vertices
    this.shieldBubble = new THREE.Group();
    const shieldGeo = new THREE.IcosahedronGeometry(1.7, 1);
    this.shieldBubble.add(new THREE.Mesh(
      shieldGeo,
      new THREE.MeshBasicMaterial({ color: 0x59c2ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, fog: false }),
    ));
    this.shieldBubble.add(new THREE.Mesh(
      shieldGeo,
      new THREE.MeshBasicMaterial({ color: 0x9fe8ff, wireframe: true, transparent: true, opacity: 0.75, fog: false }),
    ));
    this.shieldBubble.visible = false;
    this.playerGroup.add(this.shieldBubble);

    // wing blaster pods (visible while WING is active): 2 extra cannons per side
    this.wingPods = new THREE.Group();
    for (const x of [-2.1, -1.6, 1.6, 2.1]) {
      this.wingPods.add(part(new THREE.BoxGeometry(0.28, 0.28, 0.9), 0xffd23f, [x, -0.08, 0.2], [0, 0, 0], 0x664400));
    }
    this.wingPods.visible = false;
    this.playerGroup.add(this.wingPods);

    // visible ship upgrades after each boss: tier 1, 2, 3
    const mkUp = (fn: (g: THREE.Group) => void) => {
      const g = new THREE.Group();
      fn(g);
      g.visible = false;
      this.playerGroup.add(g);
      return g;
    };
    this.up1 = mkUp((g) => {
      g.add(part(new THREE.BoxGeometry(0.5, 0.3, 1.1), 0x2ec5ff, [1.9, 0, 0.4], [0, 0, 0], 0x0a3366));
      g.add(part(new THREE.BoxGeometry(0.5, 0.3, 1.1), 0x2ec5ff, [-1.9, 0, 0.4], [0, 0, 0], 0x0a3366));
      g.add(part(new THREE.BoxGeometry(0.12, 0.6, 0.5), 0xffd23f, [0, 0.65, 0.9], [0, 0, 0], 0x664400));
    });
    this.up2 = mkUp((g) => {
      g.add(part(new THREE.ConeGeometry(0.22, 1.2, 5), 0xff3d6e, [0, 0, -1.6], [Math.PI / 2, 0, 0], 0x440011));
      g.add(part(new THREE.BoxGeometry(3.4, 0.1, 0.5), 0xffd23f, [0, -0.15, 0.9], [0, 0, 0], 0x664400));
      g.add(part(new THREE.BoxGeometry(0.2, 0.2, 1.3), 0x39ffd0, [1.2, 0.1, 0.1], [0, 0, 0], 0x0a5a48));
      g.add(part(new THREE.BoxGeometry(0.2, 0.2, 1.3), 0x39ffd0, [-1.2, 0.1, 0.1], [0, 0, 0], 0x0a5a48));
    });
    this.up3 = mkUp((g) => {
      g.add(part(new THREE.ConeGeometry(0.18, 1.0, 4), 0xffd23f, [0.5, 0.8, 0.6], [0, 0, -0.4], 0x664400));
      g.add(part(new THREE.ConeGeometry(0.18, 1.0, 4), 0xffd23f, [-0.5, 0.8, 0.6], [0, 0, 0.4], 0x664400));
      g.add(part(new THREE.BoxGeometry(0.9, 0.25, 0.9), 0xff3d6e, [0, -0.3, 1.0], [0, 0, 0], 0x440011));
    });

    // collect player hull materials so the theme can repaint the ship each wave
    this.playerGroup.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.userData.ink && o.material instanceof THREE.MeshToonMaterial) {
        const hex = (o.material as THREE.MeshToonMaterial).color.getHex();
        const role = hex === 0xff3d6e ? 0 : hex === 0x2ec5ff ? 1 : hex === 0xffd23f ? 2 : hex === 0x39ffd0 ? 3 : 4;
        this.playerMats.push({ m: o.material as THREE.MeshToonMaterial, role });
      }
    });
    this.playerTgts = [new THREE.Color(0xff3d6e), new THREE.Color(0x2ec5ff), new THREE.Color(0xffd23f), new THREE.Color(0x39ffd0), new THREE.Color(0xf4f1ff)];

    // Crosshair: cyan rings + arms, yellow ticks + centre dots (like the reference)
    this.reticle = new THREE.Group();
    const cyan = new THREE.LineBasicMaterial({ color: 0x6dfff0, transparent: true, opacity: 0.95, fog: false });
    const yellow = new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95, fog: false });
    const ring = (r: number, mat: THREE.Material) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
      l.position.z = -18;
      return l;
    };
    this.reticle.add(ring(1.0, cyan), ring(0.62, cyan));
    // yellow clock ticks around the ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.16, 0)]),
        yellow,
      );
      t.position.set(Math.cos(a) * 0.81, Math.sin(a) * 0.81, -18);
      t.rotation.z = a - Math.PI / 2;
      this.reticle.add(t);
    }
    // dark centre disc with yellow dots
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x0a1a2e, transparent: true, opacity: 0.85, fog: false }),
    );
    disc.position.z = -18;
    this.reticle.add(disc);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false });
    for (const [x, y] of [[0, 0], [0.22, 0.22], [-0.22, 0.22], [0.22, -0.22], [-0.22, -0.22]] as const) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), dotMat);
      d.position.set(x, y, -18);
      this.reticle.add(d);
    }
    // four cyan arms with yellow tips
    const armMat = new THREE.MeshBasicMaterial({ color: 0x6dfff0, fog: false });
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false });
    for (const [x, y, w, h] of [[0, 1.45, 0.18, 0.7], [0, -1.45, 0.18, 0.7], [1.45, 0, 0.7, 0.18], [-1.45, 0, 0.7, 0.18]] as const) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), armMat);
      arm.position.set(x, y, -18);
      this.reticle.add(arm);
    }
    for (const [x, y, w, h] of [[0, 1.9, 0.24, 0.2], [0, -1.9, 0.24, 0.2], [1.9, 0, 0.2, 0.24], [-1.9, 0, 0.2, 0.24]] as const) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), tipMat);
      tip.position.set(x, y, -18);
      this.reticle.add(tip);
    }
    const guide = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -18)]),
      new THREE.LineBasicMaterial({ color: 0x6dfff0, transparent: true, opacity: 0.22, fog: false }),
    );
    this.reticle.add(guide);
    this.scene.add(this.reticle);    this.scene.add(this.reticle);    this.scene.add(this.reticle);    this.scene.add(this.reticle);

    this.bitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), MAX_BITS);
    this.bitMesh.setColorAt(0, new THREE.Color());
    this.bitMesh.count = 0;
    this.bitMesh.frustumCulled = false;
    this.scene.add(this.bitMesh);

    // Speed-line star field
    const pts = new Float32Array(450 * 6);
    for (let i = 0; i < 450; i++) {
      const x = rand(-60, 60), y = rand(-40, 40), z = rand(-130, 15);
      pts.set([x, y, z, x, y, z + rand(0.3, 1.6)], i * 6);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    this.starMat = new THREE.LineBasicMaterial({ color: THEMES[0].stars, fog: false });
    this.stars = new THREE.LineSegments(sg, this.starMat);
    this.stars.frustumCulled = false;
    this.scene.add(this.stars);

    // Neon gates rushing past below, for a sense of depth
    this.gridMat = new THREE.MeshBasicMaterial({ color: THEMES[0].grid });
    const gateGeo = new THREE.BoxGeometry(34, 0.12, 0.25);
    for (let i = 0; i < 12; i++) {
      const bar = new THREE.Mesh(gateGeo, this.gridMat);
      bar.position.set(0, -9, -i * 10);
      this.rings.push(bar);
      this.scene.add(bar);
    }
    const railGeo = new THREE.BoxGeometry(0.12, 0.12, 150);
    for (let x = -17; x <= 17; x += 8.5) {
      const rail = new THREE.Mesh(railGeo, this.gridMat);
      rail.position.set(x, -9, -60);
      this.scene.add(rail);
    }

    // living, pixelated planets: chunky low-poly worlds, kept to the edges as pure background
    const planet = (r: number, x: number, y: number, z: number, kind: PlanetKind, speed: number) => {
      const baseColor = PLANET_BASE[kind];
      const g = new THREE.Group();
      const pi = this.planetTgts.length;
      g.userData.pi = pi;
      g.userData.kind = kind;
      const base = part(new THREE.IcosahedronGeometry(r, 1), baseColor, [0, 0, 0], [0, 0, 0], 0, r * 0.04);
      base.userData.planetBase = true;
      g.add(base);
      // continent / crater / storm patches make each world feel alive and distinct
      const patches = PLANET_PATCHES[kind];
      const nPatch = 4 + Math.floor(rand(0, 5));
      const patchMeshes: THREE.Mesh[] = [];
      for (let i = 0; i < nPatch; i++) {
        const dir = new THREE.Vector3().randomDirection();
        const pr = r * rand(0.16, 0.4);
        const patch = part(
          new THREE.IcosahedronGeometry(pr, 0),
          patches[i % patches.length],
          [dir.x * r * 0.92, dir.y * r * 0.92, dir.z * r * 0.92],
          [rand(0, 3), rand(0, 3), 0],
          0x0a2a12,
          pr * 0.15,
        );
        patch.scale.set(1, 0.6, 1);
        g.add(patch);
        patchMeshes.push(patch);
      }
      g.userData.patches = patchMeshes;
      // gas-giant bands
      const bands: THREE.Mesh[] = [];
      for (const by of [-0.35, 0.35]) {
        const band = part(new THREE.TorusGeometry(r * 1.02, r * 0.07, 3, 32), patches[0], [0, by * r, 0], [Math.PI / 2, 0, 0], 0, r * 0.02);
        band.visible = PLANET_BANDED.has(kind);
        g.add(band);
        bands.push(band);
      }
      g.userData.bands = bands;
      // soft atmosphere halo
      const atmo = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r * 1.12, 1),
        new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.16, fog: false }),
      );
      g.add(atmo);
      // ring (always built, shown only for ringed worlds)
      const ring = part(new THREE.TorusGeometry(r * 1.6, r * 0.12, 3, 36), 0xffd23f, [0, 0, 0], [1.3, 0.2, 0], 0, 0.2);
      ring.visible = PLANET_RINGED.has(kind);
      g.add(ring);
      g.userData.ring = ring;
      // only the base sphere follows the (slow) colour target; patches keep their own colours
      const m = toon(baseColor).clone();
      m.color.copy((base.material as THREE.MeshToonMaterial).color);
      m.fog = false;
      base.material = m;
      this.planetMats.push({ m, pi });
      this.planetTgts.push(new THREE.Color(baseColor));
      this.planetSpeeds.push(speed);
      this.planetDrift.push(new THREE.Vector2(rand(-0.5, 0.5), rand(-0.35, 0.35)));
      this.planetSpin.push(rand(0.03, 0.12) * (Math.random() < 0.5 ? -1 : 1));
      g.position.set(x, y, z);
      this.planets.push(g);
      this.scene.add(g);
    };
    // spread across the whole depth and kept to the edges: never in the firing/combat lane
    planet(11, -58, 24, -230, "saturn", 2.5);
    planet(8, 54, -16, -210, "jupiter", 3);
    planet(6, -50, -22, -190, "earth", 3.5);
    planet(5, 58, 26, -170, "neptune", 4);
    planet(4, -46, 30, -150, "venus", 4.5);
    planet(3, 46, -28, -135, "mars", 5);
    planet(5, -62, 8, -120, "uranus", 3);
    planet(3, 62, 12, -105, "mercury", 5.5);
    planet(6, -40, -32, -240, "ocean", 2.5);
    planet(7, 40, 32, -220, "forest", 3);

    this.bindInput(canvas);
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(host);
    this.cleanup.push(() => ro.disconnect());
    this.resize();
    this.emit();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- themed sky ----------
  private initSky(theme: ThemeDef) {
    this.skyCanvas.width = 160;
    this.skyCanvas.height = 160;
    this.bandsCur = theme.sky.map((s) => new THREE.Color(s));
    this.bandsFrom = this.bandsCur.map((c) => c.clone());
    this.bandsTgt = this.bandsCur.map((c) => c.clone());
    this.skyDots = [];
    for (let i = 0; i < 180; i++) {
      this.skyDots.push({ x: Math.floor(rand(0, 160)), y: Math.floor(rand(0, 160)), c: i % 3 });
    }
    this.drawSky();
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.magFilter = this.skyTex.minFilter = THREE.NearestFilter;
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
  }

  private drawSky() {
    const g = this.skyCtx, c = this.skyCanvas;
    const e = this.skyT * this.skyT * (3 - 2 * this.skyT); // smoothstep
    const h = c.height / this.bandsCur.length;
    const tmp = new THREE.Color();
    this.bandsCur.forEach((band, i) => {
      tmp.lerpColors(this.bandsFrom[i], this.bandsTgt[i], e);
      band.copy(tmp);
      g.fillStyle = `#${tmp.getHexString()}`;
      g.fillRect(0, i * h, c.width, h + 1);
      if (i) for (let x = 0; x < c.width; x += 2) g.fillRect(x, i * h - 2, 1, 1); // dither seam
    });
    const tint = this.starMat ? `#${this.starMat.color.getHexString()}` : "#cfe4ff";
    for (const d of this.skyDots) {
      g.fillStyle = d.c === 0 ? "#ffffff" : d.c === 1 ? tint : "#ffd6f2";
      g.fillRect(d.x, d.y, 1, 1);
    }
  }

  private applyTheme(idx: number) {
    const t = THEMES[idx % THEMES.length];
    this.themeName = t.name;
    this.bandsFrom = this.bandsCur.map((c) => c.clone());
    this.bandsTgt = t.sky.map((s) => new THREE.Color(s));
    this.skyT = 0;
    this.fogTgt.set(t.fog);
    this.gridTgt.set(t.grid);
    this.starTgt.set(t.stars);
    // planets keep their own living colours; the player ship takes the wave's colours
    this.playerTgts[0].set(t.e[2]);
    this.playerTgts[1].set(t.e[0]);
    this.playerTgts[2].set(t.e[1]);
    this.playerTgts[3].set(t.e[0]);
  }

  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    const aspect = w / h;
    // render small, upscale with nearest neighbour = chunky pixels
    const scale = Math.max(1, Math.min(w, h) / 500);
    this.renderer.setSize(Math.round(w / scale), Math.round(h / scale), false);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 76 : 62;
    this.camera.updateProjectionMatrix();
    this.bounds.x = clamp(3 + aspect * 4.5, 5, 9.5);
    this.bounds.y = clamp(4 + aspect * 1.1, 4.3, 5.8);
  }

  // ---------- input ----------
  private bindInput(canvas: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(t, fn);
      this.cleanup.push(() => window.removeEventListener(t, fn));
    };
    const used = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD"];
    on("keydown", (e) => {
      if (used.includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      const p = this.state.phase;
      if (e.code === "Enter" || (e.code === "Space" && (p === "menu" || p === "over"))) {
        e.preventDefault();
        if (p === "menu" || p === "over") this.start();
        else if (p === "paused") this.togglePause();
      }
      if (e.code === "KeyP" || e.code === "Escape") this.togglePause();
      if (e.code === "KeyB" || e.code === "KeyX") this.bomb();
      if (e.code === "KeyM") this.toggleMute();
    });
    on("keyup", (e) => this.keys.delete(e.code));
    on("blur", () => {
      this.keys.clear();
      this.touch = null;
      if (this.state.phase === "playing") this.togglePause();
    });
    // block iOS pinch-zoom gestures entirely
    const noGesture = (e: Event) => e.preventDefault();
    document.addEventListener("gesturestart", noGesture);
    document.addEventListener("gesturechange", noGesture);
    this.cleanup.push(() => {
      document.removeEventListener("gesturestart", noGesture);
      document.removeEventListener("gesturechange", noGesture);
    });

    // No joystick, no auto-fire: the ship flies to and fires only while touched/held (or Space on keyboard).
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", (e) => {
      if (this.touch) return;
      e.preventDefault();
      this.audio.unlock();
      canvas.setPointerCapture(e.pointerId);
      this.touch = { id: e.pointerId };
      if (this.state.phase === "playing") {
        this.aimAt(e.clientX, e.clientY, e.pointerType);
        if (this.cooldown <= 0) {
          this.fire();
          this.cooldown = this.state.rapid > 0 ? 0.09 : 0.14;
        }
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.touch || this.touch.id !== e.pointerId || this.state.phase !== "playing") return;
      this.aimAt(e.clientX, e.clientY, e.pointerType);
    });
    const end = (e: PointerEvent) => {
      if (this.touch?.id === e.pointerId) this.touch = null;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  /** Map a screen point to the z=0 flight plane; on touch, hover slightly above the thumb. */
  private aimAt(clientX: number, clientY: number, pointerType: string) {
    const rect = this.host.getBoundingClientRect();
    const ndc = new THREE.Vector3(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
      0.5,
    );
    this.camera.updateMatrixWorld();
    ndc.unproject(this.camera);
    const dir = ndc.sub(this.camera.position).normalize();
    if (dir.z >= -0.001) return;
    const t = -this.camera.position.z / dir.z;
    const wx = this.camera.position.x + dir.x * t;
    const wy = this.camera.position.y + dir.y * t;
    // lift scales with screen height so the ship clears the thumb on any phone
    const lift = pointerType === "touch" ? clamp(rect.height * 0.004, 1.2, 2.1) : 0;
    const nx = clamp(wx, -this.bounds.x, this.bounds.x);
    const ny = clamp(wy + lift, -this.bounds.y, this.bounds.y);
    // smooth the target itself: no jitter, no overshoot, still 1:1 with the finger
    this.target.x = damp(this.target.x, nx, 30, 1 / 60);
    this.target.y = damp(this.target.y, ny, 30, 1 / 60);
  }

  private async requestWake() {
    try {
      this.wakeLock = await navigator.wakeLock?.request("screen");
    } catch { /* wake lock unsupported or denied — the game still plays fine */ }
  }

  private releaseWake() {
    this.wakeLock?.release().catch(() => {});
    this.wakeLock = null;
  }

  // ---------- public actions ----------
  start() {
    this.audio.unlock();
    this.clearWorld();
    Object.assign(this.state, { phase: "playing", score: 0, level: 1, hp: MAX_HP, bombs: 2, combo: 0, triple: 0, shield: 0, wing: 0, rapid: 0, slow: 0, score2: 0 });
    this.pos.set(0, -1);
    this.target.set(0, -1);
    this.vel.set(0, 0);
    this.touch = null;
    this.cooldown = 0;
    this.comboTime = 0;
    this.bannerTime = 0;
    this.invuln = 2;
    this.startLevel(1);
    this.audio.startMusic();
    void this.requestWake(); // keep the phone screen lit during the run
    this.emit();
  }

  togglePause() {
    if (this.state.phase === "playing") {
      this.state.phase = "paused";
      this.audio.stopMusic();
      this.releaseWake();
    } else if (this.state.phase === "paused") {
      this.audio.unlock();
      this.state.phase = "playing";
      this.audio.startMusic();
      void this.requestWake();
    }
    this.keys.clear();
    this.touch = null;
    this.emit();
  }

  selectShip(i: number) {
    if (i < 0 || i >= 5 || this.bosses < SHIP_UNLOCK[i]) return;
    this.shipIdx = i;
    this.state.ship = i;
    this.ships.forEach((sh, j) => (sh.group.visible = j === i));
    try {
      localStorage.setItem("starpunch-ship", String(i));
    } catch { /* ignore */ }
    this.emit();
  }

  toMenu() {
    this.state.phase = "menu";
    this.clearWorld();
    this.audio.stopMusic();
    this.releaseWake();
    this.keys.clear();
    this.touch = null;
    this.emit();
  }

  toggleMute() {
    this.state.muted = !this.state.muted;
    this.audio.setMuted(this.state.muted);
    this.emit();
  }

  bomb() {
    if (this.state.phase !== "playing" || this.state.bombs <= 0) return;
    this.state.bombs--;
    this.audio.play("bomb");
    this.shake = 1.2;
    this.popup("KA-BLAM!", new THREE.Vector3(0, 2, -6), "#ffd23f", 1);
    this.foeShots.forEach((s) => {
      this.burst(s.mesh.position, 0xff4fd8, 4, 6);
      this.scene.remove(s.mesh);
    });
    this.foeShots = [];
    for (const e of [...this.enemies]) this.damage(e, Math.ceil(e.max * (e.kind === "boss" ? 0.15 : 0.7)));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.releaseWake();
    this.cleanup.forEach((f) => f());
    this.audio.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.fx.replaceChildren();
  }

  // ---------- game flow ----------
  private clearWorld() {
    this.enemies.forEach((e) => this.scene.remove(e.obj));
    this.shots.forEach((s) => this.scene.remove(s.mesh));
    this.foeShots.forEach((s) => this.scene.remove(s.mesh));
    this.pickups.forEach((p) => this.scene.remove(p.obj));
    this.enemies = [];
    this.shots = [];
    this.foeShots = [];
    this.pickups = [];
    this.bits = [];
    this.fx.replaceChildren();
  }

  private startLevel(n: number) {
    const boss = n % 3 === 0; // fixed flow: wave, wave, boss
    this.applyTheme(n - 1);
    const tier = Math.min(3, Math.floor((n - 1) / 3));
    this.up1.visible = tier >= 1;
    this.up2.visible = tier >= 2;
    this.up3.visible = tier >= 3;
    this.state.level = n;
    this.quota = boss ? 1 : Math.min(36, 7 + n * 2);
    this.toSpawn = this.quota;
    if (boss) {
      const incoming = this.enemies.find((e) => e.kind === "boss" && e.preview);
      if (incoming) {
        incoming.preview = false;
        incoming.station = -34;
        incoming.vz = 22;
        incoming.hp = incoming.max = 270 + n * 72;
        incoming.fire = 1.2;
        this.toSpawn = 0; // the one boss is already on approach
      }
    }
    this.spawnTimer = 1.6;
    this.levelDelay = 0;
    this.state.banner = boss ? `LV ${n} · BOSS!` : `LV ${n} · ${this.themeName}`;
    this.bannerTime = 1.4;
    this.audio.play(boss ? "boss" : "level");
    // preview: the next wave drifts in from far behind while this one runs
    // (boss waves stay solo: no preview ships alongside the boss)
    if (!boss) {
      const count = (n + 1) % 3 === 0 ? 1 : 4; // one boss preview, or a small ship vanguard
      for (let i = 0; i < count; i++) this.spawnPreview(n + 1);
    }
  }

  private spawnPreview(nextN: number) {
    const kind: Kind = nextN % 3 === 0 ? "boss" : (["drone", "fighter", "bomber", "gunship", "lancer", "rock"] as Kind[])[Math.floor(Math.random() * 6)];
    const theme = THEMES[(nextN - 1) % THEMES.length];
    const obj = makeEnemy(kind, theme.e);
    const wig: THREE.Object3D[] = [];
    obj.traverse((o) => {
      if (o.userData.wiggle) {
        o.userData.tilt = o.rotation.z;
        wig.push(o);
      }
    });
    const col = { drone: theme.e[0], fighter: theme.e[1], bomber: theme.e[2], gunship: theme.e[1], lancer: theme.e[0], rock: 0xc99a70, boss: theme.e[2] }[kind];
    const bx = rand(-this.bounds.x, this.bounds.x) * 0.9;
    const by = rand(-this.bounds.y, this.bounds.y) * 0.85;
    obj.position.set(kind === "boss" ? 0 : bx, kind === "boss" ? 1 : by, -190 - Math.random() * 40);
    this.scene.add(obj);
    this.enemies.push({
      kind, obj, hp: 9999, max: 9999, r: 2, vz: 8, t: rand(0, 6), bx, by, fire: 999, flash: 0,
      fired: false, col, preview: true, lit: false, station: -90, stay: 999, move: 1,
      burst: 0, burstT: 0, dodge: new THREE.Vector2(), dodgeCd: 0, summons: 0, wig,
    });
  }

  private spawn(minion = false) {
    const n = this.state.level;
    let kind: Kind = "drone";
    if (!minion && n % 3 === 0) {
      kind = "boss";
    } else if (!minion) {
      // endless roster: newer species join the war as levels climb
      const pool: Kind[] = ["drone", "drone", "drone", "drone", "rock"];
      if (n >= 2) pool.push("fighter", "fighter", "fighter");
      if (n >= 3) pool.push("bomber", "bomber");
      if (n >= 4) pool.push("gunship", "gunship");
      if (n >= 5) pool.push("lancer", "lancer");
      if (n >= 5) pool.splice(0, 2); // fewer basic drones later on
      kind = pool[Math.floor(Math.random() * pool.length)];
    }
    const toughness = 1 + (n - 1) * 0.10; // endless, gradual climb
    const base = {
      drone: { hp: 4, r: 1.15, vz: 17, station: rand(-30, -20) },
      fighter: { hp: 10, r: 1.3, vz: 17, station: rand(-30, -20) },
      bomber: { hp: 9, r: 1.2, vz: 15, station: rand(-34, -26) },
      gunship: { hp: 22, r: 1.8, vz: 12, station: rand(-38, -30) },
      lancer: { hp: 10, r: 1.15, vz: 22, station: rand(-42, -34) },
      rock: { hp: 8, r: 1.4, vz: 14, station: -25 },
      boss: { hp: 270 + n * 72, r: 2.8, vz: 22, station: -34 },
    }[kind];
    const hp = kind === "boss" ? base.hp : Math.round(base.hp * toughness);
    const theme = THEMES[(n - 1) % THEMES.length];
    const obj = makeEnemy(kind, theme.e);
    const wig: THREE.Object3D[] = [];
    obj.traverse((o) => {
      if (o.userData.wiggle) {
        o.userData.tilt = o.rotation.z;
        wig.push(o);
      }
    });
    const col = { drone: theme.e[0], fighter: theme.e[1], bomber: theme.e[2], gunship: theme.e[1], lancer: theme.e[0], rock: 0xc99a70, boss: theme.e[2] }[kind];
    const bx = rand(-this.bounds.x, this.bounds.x) * 0.9;
    const by = rand(-this.bounds.y, this.bounds.y) * 0.85;
    obj.position.set(kind === "boss" ? 0 : bx, kind === "boss" ? 1 : by, -180);
    obj.scale.setScalar(0.2); // warp in from far behind, never pop in
    this.scene.add(obj);
    this.enemies.push({
      kind, obj, hp, max: hp, r: base.r,
      vz: Math.min(34, base.vz * (kind === "boss" ? 1 : 1 + (n - 1) * 0.035)),
      t: rand(0, 6), bx, by, fire: 1.2, flash: 0, fired: false, col,
      lit: false, station: base.station, stay: { drone: 10, fighter: 9, bomber: 11, gunship: 12, lancer: 8, rock: 999, boss: 999 }[kind], move: rand(1, 2.5), preview: false,
      burst: 0, burstT: 0, dodge: new THREE.Vector2(), dodgeCd: rand(0.5, 1.5), summons: 0, wig,
    });
  }

  private shootAt(from: THREE.Vector3, tx: number, ty: number, mul = 1) {
    const speed = (23 + Math.min(this.state.level, 25) * 0.9) * mul;
    const v = new THREE.Vector3(tx, ty, 0).sub(from).normalize().multiplyScalar(speed);
    const mesh = new THREE.Mesh(this.foeGeo, this.foeMat);
    mesh.position.copy(from);
    if (mul > 1.4) mesh.scale.set(0.8, 0.8, 2.6); // sniper bolts look like streaks
    this.scene.add(mesh);
    this.foeShots.push({ mesh, v, life: 7 });
  }

  /** Aim where the player is heading, not just where they are. Smarter every level. */
  private leadShot(from: THREE.Vector3, offX = 0, offY = 0, mul = 1) {
    const n = this.state.level;
    const speed = (23 + Math.min(n, 25) * 0.9) * mul;
    const t = (Math.abs(from.z) / speed) * Math.min(0.9, 0.38 + n * 0.06);
    const tx = clamp(this.pos.x + this.shipVel.x * t, -this.bounds.x, this.bounds.x);
    const ty = clamp(this.pos.y + this.shipVel.y * t, -this.bounds.y, this.bounds.y);
    this.shootAt(from, tx + offX, ty + offY, mul);
  }

  private fire() {
    const wing = this.state.wing > 0;
    const triple = !wing && this.state.triple > 0;
    const offs = wing ? [-2, -1, 0, 1, 2] : triple ? [-1, 0, 1] : [-1, 1];
    const aim = new THREE.Vector3(this.pos.x, this.pos.y, -18); // the crosshair point
    for (const off of offs) {
      const mesh = new THREE.Mesh(this.shotGeo, this.shotMat);
      mesh.position.set(this.pos.x + off * (wing ? 0.85 : triple ? 1.1 : 0.55), this.pos.y, -0.8);
      // every bolt converges exactly onto the crosshair
      const v = aim.clone().sub(mesh.position).normalize().multiplyScalar(85);
      mesh.lookAt(mesh.position.clone().add(v));
      this.scene.add(mesh);
      this.shots.push({ mesh, v, life: 1.3 });
    }
    this.audio.play("shoot");
  }

  private damage(e: Enemy, amount: number) {
    if (e.preview || e.hp <= 0 || e.obj.position.z < -90) return;
    e.hp -= amount;
    if (e.hp > 0) {
      e.flash = 0.07;
      return;
    }
    const p = e.obj.position.clone();
    const boss = e.kind === "boss";
    if (boss) {
      this.bosses++;
      this.state.bosses = this.bosses;
      try {
        localStorage.setItem("starpunch-bosses", String(this.bosses));
      } catch { /* ignore */ }
    }
    this.removeEnemy(e);
    this.burst(p, e.col, boss ? 120 : 18, boss ? 22 : 11);
    this.burst(p, 0xffe14a, boss ? 80 : 10, boss ? 16 : 7);
    this.audio.play(boss ? "bomb" : "boom");
    this.shake = Math.max(this.shake, boss ? 1.6 : 0.25);
    this.state.combo++;
    this.comboTime = 3;
    const mult = Math.min(8, 1 + Math.floor(this.state.combo / 5));
    const pts = { drone: 100, fighter: 250, bomber: 300, gunship: 400, lancer: 350, rock: 150, boss: 5000 }[e.kind] * mult * (this.state.score2 > 0 ? 2 : 1);
    this.state.score += pts;
    // minimal text: tiny score ticks, milestone callouts only — never cluttering the fight
    this.popup(`+${pts}`, p, "#ffffff", 0.45);
    if (boss) this.popup("MEGA KO!", p, "#ff5f8f", 1.5);
    else if (this.state.combo % 5 === 0) this.popup(`x${mult} COMBO!`, p, "#ffd23f", 0.85);
    if (boss) {
      // boss loot: guaranteed bomb + heal + a random buff
      this.drop(p, "bomb");
      this.drop(p.clone().add(new THREE.Vector3(2, 0, 0)), "heal");
      this.drop(p.clone().add(new THREE.Vector3(-2, 0, 0)), this.randomBuff());
    } else if (Math.random() < 0.2) {
      this.drop(p, this.randomBuff());
    }
  }

  private randomBuff(): Pickup["type"] {
    const pool: Pickup["type"][] = ["heal", "wing", "bomb", "shield", "rapid", "wing", "shield", "rapid", "triple", "slow", "score"];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private removeEnemy(e: Enemy) {
    this.scene.remove(e.obj);
    this.enemies.splice(this.enemies.indexOf(e), 1);
  }

  private drop(from: THREE.Vector3, type: Pickup["type"]) {
    const obj = new THREE.Group();
    const color = { heal: 0x4dff7a, triple: 0x35c8ff, bomb: 0x2a2a3a, shield: 0x59c2ff, wing: 0xffd23f, rapid: 0xffb020, slow: 0x59c2ff, score: 0xd24dff }[type];
    if (type === "heal") {
      // green plus
      obj.add(part(new THREE.BoxGeometry(1.2, 0.42, 0.42), color, [0, 0, 0], [0, 0, 0], 0x115522));
      obj.add(part(new THREE.BoxGeometry(0.42, 1.2, 0.42), color, [0, 0, 0], [0, 0, 0], 0x115522));
    } else if (type === "triple") {
      for (const x of [-0.45, 0, 0.45]) obj.add(part(new THREE.ConeGeometry(0.2, 1, 5), color, [x, 0, 0], [0, 0, 0], 0x0a3366));
    } else if (type === "shield") {
      // blue shield emblem
      obj.add(part(new THREE.BoxGeometry(1.1, 0.35, 0.3), color, [0, 0.45, 0], [0, 0, 0], 0x0a2a55));
      obj.add(part(new THREE.ConeGeometry(0.65, 1.1, 4), color, [0, -0.25, 0], [Math.PI, 0, 0], 0x0a2a55));
    } else if (type === "wing") {
      // wing with blaster pods
      obj.add(part(new THREE.BoxGeometry(1.6, 0.18, 0.5), color, [0, 0, 0], [0, 0, 0], 0x664400));
      for (const x of [-0.55, 0.55]) obj.add(part(new THREE.BoxGeometry(0.3, 0.3, 0.7), 0x2ec5ff, [x, 0, 0.3], [0, 0, 0], 0x0a3366));
    } else if (type === "rapid") {
      // three orange rapid-fire bullets
      for (const x of [-0.5, 0, 0.5]) obj.add(part(new THREE.BoxGeometry(0.22, 0.9, 0.22), color, [x, 0, 0], [0, 0, 0], 0x664400));
    } else if (type === "slow") {
      obj.add(part(new THREE.IcosahedronGeometry(0.5, 2), color, [0, 0, 0], [0, 0, 0], 0x0a2a55));
      obj.add(part(new THREE.BoxGeometry(0.12, 0.5, 0.12), 0xffffff, [0, 0.15, 0.3], [0, 0, 0], 0));
    } else if (type === "score") {
      obj.add(part(new THREE.OctahedronGeometry(0.6), color, [0, 0, 0], [0, 0, 0], 0x440066));
    } else {
      // black bomb with fuse + spark
      obj.add(part(new THREE.IcosahedronGeometry(0.6, 2), 0x1a1a2e, [0, -0.1, 0], [0, 0, 0], 0));
      obj.add(part(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 5), 0x8a6a3a, [0.15, 0.6, 0], [0, 0, -0.5], 0));
      obj.add(part(new THREE.IcosahedronGeometry(0.18), 0xffb020, [0.3, 0.85, 0], [0, 0, 0], 0x664400));
    }
    obj.add(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 4, 36), new THREE.MeshBasicMaterial({ color })));
    obj.scale.setScalar(1.5); // icons render larger + sharper than the world

    // parked on the flight plane: it never moves, you have to go and get it
    const x = clamp(from.x, -this.bounds.x * 0.85, this.bounds.x * 0.85);
    const y = clamp(from.y, -this.bounds.y * 0.85, this.bounds.y * 0.85);
    obj.position.set(x, y, 0);
    if (Math.hypot(x - this.pos.x, y - this.pos.y) < 3.2) obj.position.x = this.pos.x > 0 ? this.pos.x - 3.8 : this.pos.x + 3.8;
    this.scene.add(obj);
    this.pickups.push({ obj, type, life: 10 });
  }

  private hurt() {
    if (this.state.shield > 0 || this.invuln > 0 || this.state.phase !== "playing") return;
    this.state.hp--;
    this.state.combo = 0;
    this.state.triple = 0;
    this.invuln = 1.4;
    this.shake = 1;
    this.audio.play("hurt");
    this.popup("OUCH!", this.playerGroup.position, "#ff3d6e", 0.8);
    this.host.animate?.([{ filter: "brightness(2) sepia(1) hue-rotate(-50deg) saturate(4)" }, { filter: "none" }], 300);
    if (this.state.hp <= 0) {
      this.state.phase = "over";
      this.releaseWake();
      this.burst(this.playerGroup.position, 0xff3d6e, 90, 14);
      this.burst(this.playerGroup.position, 0xffe14a, 60, 9);
      this.audio.stopMusic();
      this.audio.play("over");
      if (this.state.score > this.state.best) {
        this.state.best = this.state.score;
        try {
          localStorage.setItem("starpunch-best", String(this.state.best));
        } catch { /* ignore */ }
      }
    }
  }

  private burst(at: THREE.Vector3, color: number, n: number, speed: number) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.bits.length < MAX_BITS; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(0.3, 1) * speed);
      const life = rand(0.35, 0.9);
      this.bits.push({ p: at.clone(), v, life, max: life, size: rand(0.15, 0.55), color: c });
    }
  }

  private popup(text: string, world: THREE.Vector3, color: string, scale: number) {
    const v = world.clone().project(this.camera);
    if (v.z > 1) return;
    const el = document.createElement("div");
    el.className = "popup";
    el.textContent = text;
    // keep popups below the top HUD/boss bar, yet still in the upper band away from the ship
    const w = this.host.clientWidth || 360;
    const h = this.host.clientHeight || 640;
    const hasBoss = this.enemies.some((e) => e.kind === "boss");
    const safeTopPx = (w < 640 ? 132 : 96) + (hasBoss ? 52 : 0) + (this.bannerTime > 0 ? 38 : 0);
    const rawY = clamp((1 - v.y) * 50, 20, 85);
    const bandY = clamp(0.18 + (rawY / 100) * 0.14, 0.18, 0.32) * h;
    el.style.left = `${clamp((v.x + 1) * 50, 14, 86)}%`;
    el.style.top = `${Math.min(h * 0.42, Math.max(safeTopPx, bandY))}px`;
    el.style.color = color;
    el.style.fontSize = `${scale * clamp(w / 26, 13, 24)}px`;
    el.style.setProperty("--tilt", `${rand(-10, 10)}deg`);
    el.addEventListener("animationend", () => el.remove());
    this.fx.appendChild(el);
  }

  // ---------- loop ----------
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.04, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.state.phase !== "paused") this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number) {
    this.time += dt;
    const s = this.state;
    const playing = s.phase === "playing";
    this.scroll(dt, s.phase === "menu" ? 0.5 : 1);

    // environment theme transition
    const k = 1 - Math.exp(-2.2 * dt);
    (this.scene.fog as THREE.Fog).color.lerp(this.fogTgt, k);
    this.gridMat.color.lerp(this.gridTgt, k);
    this.starMat.color.lerp(this.starTgt, k);
    this.planetMats.forEach(({ m, pi }) => m.color.lerp(this.planetTgts[pi], k));
    if (this.skyT < 1) {
      this.skyT = Math.min(1, this.skyT + dt / 1.4);
      this.drawSky();
      this.skyTex.needsUpdate = true;
    }

    // ship movement
    if (playing) {
      const kx = this.keys;
      const ix = (kx.has("ArrowRight") || kx.has("KeyD") ? 1 : 0) - (kx.has("ArrowLeft") || kx.has("KeyA") ? 1 : 0);
      const iy = (kx.has("ArrowUp") || kx.has("KeyW") ? 1 : 0) - (kx.has("ArrowDown") || kx.has("KeyS") ? 1 : 0);
      this.vel.x = damp(this.vel.x, ix * 17, 22, dt);
      this.vel.y = damp(this.vel.y, iy * 19, 22, dt);
      this.target.x = clamp(this.target.x + this.vel.x * dt, -this.bounds.x, this.bounds.x);
      this.target.y = clamp(this.target.y + this.vel.y * dt, -this.bounds.y, this.bounds.y);
    } else if (s.phase === "menu") {
      this.target.set(Math.sin(this.time * 0.7) * 2, -1.5 + Math.sin(this.time * 1.3) * 0.5);
    }
    const px = this.pos.x, py = this.pos.y;
    this.pos.x = damp(this.pos.x, this.target.x, 20, dt);
    this.pos.y = damp(this.pos.y, this.target.y, 20, dt);
    if (dt > 0) this.shipVel.set((this.pos.x - px) / dt, (this.pos.y - py) / dt);
    const ship = this.playerGroup;
    ship.position.set(this.pos.x, this.pos.y, 0);
    if (dt > 0) {
      ship.rotation.z = damp(ship.rotation.z, clamp(-(this.pos.x - px) / dt * 0.055, -0.8, 0.8), 9, dt);
      ship.rotation.x = damp(ship.rotation.x, clamp((this.pos.y - py) / dt * 0.035, -0.4, 0.4), 9, dt);
    }
    this.ships[this.shipIdx].flame.scale.set(1, 0.8 + Math.random() * 0.6, 1);
    const pk = 1 - Math.exp(-3 * dt);
    this.playerMats.forEach(({ m, role }) => m.color.lerp(this.playerTgts[role], pk));
    this.shieldBubble.visible = s.shield > 0;
    this.shieldBubble.rotation.y += dt * 2;
    this.wingPods.visible = s.wing > 0;
    this.invuln -= dt;
    ship.visible = s.phase !== "over" && (this.invuln <= 0 || Math.floor(this.time * 14) % 2 === 0);
    this.reticle.position.copy(ship.position);
    this.reticle.rotation.z += dt * 0.6;
    this.reticle.visible = playing;

    // camera
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const sh = this.shake * this.shake * 0.4;
    // medium-far chase camera, slightly above and centred behind the ship
    this.camera.position.set(this.pos.x * 0.6 + rand(-sh, sh), this.pos.y * 0.55 + 3.1 + rand(-sh, sh), 14.8);
    this.camera.lookAt(this.pos.x * 0.65, this.pos.y * 0.55, -13);

    if (playing) this.updateRules(dt);
    this.updateEnemies(dt);
    this.updateShots(dt);
    this.updatePickups(dt);
    this.updateBits(dt);
    this.emit();
  }

  private scroll(dt: number, k: number) {
    const attr = this.stars.geometry.getAttribute("position") as THREE.BufferAttribute;
    const a = attr.array as Float32Array;
    for (let i = 0; i < a.length; i += 6) {
      let z = a[i + 2] + 55 * dt * k;
      const len = a[i + 5] - a[i + 2];
      if (z > 15) z -= 145;
      a[i + 2] = z;
      a[i + 5] = z + len;
    }
    attr.needsUpdate = true;
    for (const r of this.rings) {
      r.position.z += 22 * dt * k;
      if (r.position.z > 10) r.position.z -= 120;
    }
    // planets float freely the full depth; they only recycle after passing behind the camera
    this.planets.forEach((p, i) => {
      p.position.z += this.planetSpeeds[i] * dt * k;
      p.position.x += this.planetDrift[i].x * dt;
      p.position.y += this.planetDrift[i].y * dt;
      // hard-locked to the sides: planets never enter the firing/combat lane
      if (Math.abs(p.position.x) < 34) p.position.x = 34 * Math.sign(p.position.x || 1);
      p.position.y = clamp(p.position.y, -34, 36);
      p.rotation.y += this.planetSpin[i] * dt;
      p.rotation.x += this.planetSpin[i] * 0.4 * dt;
      if (p.position.z > 35) {
        // come back as a different world, still out of the combat lane
        const kind = PLANET_KINDS[Math.floor(Math.random() * PLANET_KINDS.length)];
        p.userData.kind = kind;
        const side = Math.random() < 0.5 ? -1 : 1;
        p.position.set(side * rand(38, 65), rand(-28, 32), -200 - rand(0, 60));
        this.planetDrift[i].set(rand(-0.5, 0.5), rand(-0.35, 0.35));
        this.planetSpin[i] = rand(0.03, 0.12) * (Math.random() < 0.5 ? -1 : 1);
        p.scale.setScalar(rand(0.6, 1.0));
        this.planetTgts[p.userData.pi].set(PLANET_BASE[kind]);
        const patches = PLANET_PATCHES[kind];
        (p.userData.patches as THREE.Mesh[]).forEach((patch, j) => {
          patch.material = toon(patches[j % patches.length]);
        });
        (p.userData.bands as THREE.Mesh[]).forEach((band) => (band.visible = PLANET_BANDED.has(kind)));
        const ring = p.userData.ring as THREE.Object3D | undefined;
        if (ring) ring.visible = PLANET_RINGED.has(kind);
      }
    });
  }

  private updateRules(dt: number) {
    const s = this.state;
    this.cooldown -= dt;
    if ((this.keys.has("Space") || this.touch) && this.cooldown <= 0) {
      this.fire();
      this.cooldown = s.rapid > 0 ? 0.09 : 0.14;
    }
    s.triple = Math.max(0, s.triple - dt);
    s.wing = Math.max(0, s.wing - dt);
    s.shield = Math.max(0, s.shield - dt);
    s.rapid = Math.max(0, s.rapid - dt);
    s.slow = Math.max(0, s.slow - dt);
    s.score2 = Math.max(0, s.score2 - dt);
    this.comboTime -= dt;
    if (this.comboTime <= 0) s.combo = 0;
    this.bannerTime -= dt;
    if (this.bannerTime <= 0) s.banner = "";

    this.spawnTimer -= dt;
    const cap = Math.min(7, 4 + Math.floor(s.level / 2));
    if (this.toSpawn > 0 && this.spawnTimer <= 0 && this.enemies.filter((e) => !e.preview).length < cap) {
      this.spawn();
      this.toSpawn--;
      this.spawnTimer = Math.max(0.45, 1.2 - s.level * 0.06) * rand(0.75, 1.25);
    }
    // level ends only when every active ship is destroyed; previews then roll in
    if (this.toSpawn === 0 && this.enemies.filter((e) => !e.preview).length === 0) {
      for (const e of this.enemies) {
        if (!e.preview) continue;
        e.preview = false;
        e.station = e.kind === "boss" ? -34 : -28;
        e.vz = 16;
        e.hp = e.max = e.kind === "boss" ? 270 + (s.level + 1) * 72 : 6;
        e.fire = 1.2;
      }
      if (this.levelDelay === 0) {
        s.banner = "CLEAR!";
        this.bannerTime = 1.2;
        s.score += s.level * 500;
      }
      this.levelDelay += dt;
      if (this.levelDelay > 2) {
        s.hp = Math.min(MAX_HP, s.hp + 1);
        this.startLevel(s.level + 1);
      }
    }
  }

  private updateEnemies(dt: number) {
    const n = this.state.level;
    const playing = this.state.phase === "playing";
    const slowK = this.state.slow > 0 ? 0.6 : 1;
    const rate = Math.max(0.5, 1.0 - (n - 1) * 0.045) / slowK; // steady ramp, slightly kinder
    for (const e of [...this.enemies]) {
      const p = e.obj.position;
      e.t += dt;
      e.flash -= dt;
      e.wig.forEach((w, i) => {
        w.rotation.z = (w.userData.tilt as number) + Math.sin(e.t * 5 + i) * 0.3;
        w.rotation.x = Math.sin(e.t * 4 + i * 2) * 0.3;
      });
      const enraged = e.hp < e.max / 2 ? 1.4 : 1;
      const inRange = playing && p.z > -80 && p.z < -8;
      if (inRange) e.fire -= dt * enraged;

      if (!e.preview && e.obj.scale.x < 1) e.obj.scale.setScalar(Math.min(1, e.obj.scale.x + dt * 2.2));
      if (e.preview) {
        // next wave on approach: drifts in from far behind, harmless until activated
        p.z = Math.min(-90, p.z + 10 * dt);
        p.x = e.bx + Math.sin(e.t * 1.5) * 2;
        p.y = e.by + Math.cos(e.t * 1.2) * 1;
        continue;
      }
      if (e.kind === "boss") {
        p.z = Math.min(e.station, p.z + e.vz * slowK * dt);
        p.x = damp(p.x, Math.sin(e.t * 0.7 * enraged) * this.bounds.x * 0.85, 2.2, dt);
        p.y = damp(p.y, Math.sin(e.t * 1.2) * 3, 2.2, dt);
        e.obj.children[1].rotation.z += dt * enraged * 1.5;
        if (inRange) this.bossAttack(e, dt, rate);
        // one boss, alone: no reinforcements
      } else if (e.kind === "rock") {
        // rocks bob in a fixed band and never pass you
        p.z = e.station + Math.sin(e.t * 0.8) * 8;
        e.obj.rotation.x += dt * 0.9;
        e.obj.rotation.y += dt * 0.6;
      } else {
        // hold a fixed range: drift in, then weave back and forth — never past the player
        if (p.z < e.station) p.z = Math.min(e.station, p.z + e.vz * 2.4 * slowK * dt);
        const weave = e.kind === "gunship" ? 1 : e.kind === "lancer" ? 1.6 : 2.6;
        const freq = 1.9 + (n % 4) * 0.15; // predictable per wave
        p.x = clamp(e.bx + Math.sin(e.t * freq) * weave, -this.bounds.x, this.bounds.x);
        p.y = clamp(e.by + Math.cos(e.t * freq * 0.76) * weave * 0.5, -this.bounds.y, this.bounds.y);
        p.z = clamp(p.z + Math.sin(e.t * 0.9) * 2 * dt, e.station - 8, -14);
        e.obj.rotation.z = Math.sin(e.t * freq) * 0.15;
        if (inRange) this.enemyAttack(e, dt, rate);
      }

      // white blink = hit, or about to fire
      const lit = e.flash > 0 || (inRange && e.kind !== "rock" && e.fire > 0 && e.fire < 0.16);
      if (lit !== e.lit) {
        e.lit = lit;
        setFlash(e.obj, lit);
      }

      if (e.kind !== "boss") {
        if (playing && Math.abs(p.z) < e.r && Math.hypot(p.x - this.pos.x, p.y - this.pos.y) < e.r + 0.3) {
          this.hurt();
          this.burst(p, 0xffe14a, 20, 10);
          this.removeEnemy(e);
        }
      }
    }
  }

  private enemyAttack(e: Enemy, dt: number, rate: number) {
    const p = e.obj.position;
    if (e.burst > 0 && (e.burstT -= dt) <= 0) {
      e.burst--;
      e.burstT = 0.13;
      this.leadShot(p);
    }
    if (e.fire > 0) return;
    if (e.kind === "drone") {
      this.leadShot(p);
      e.fire = rand(1.4, 2) * rate;
    } else if (e.kind === "fighter") {
      e.burst = 3;
      e.burstT = 0;
      e.fire = 2.1 * rate;
    } else if (e.kind === "bomber") {
      for (const [x, y] of [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8], [0, 0]]) this.leadShot(p, x, y, 0.65);
      e.fire = 2.8 * rate;
    } else if (e.kind === "gunship") {
      for (const x of [-4, -2, 0, 2, 4]) this.leadShot(p, x, 0);
      e.fire = 2.4 * rate;
    } else {
      this.leadShot(p, 0, 0, 1.8); // sniper
      e.fire = 2 * rate;
    }
  }

  private bossAttack(e: Enemy, dt: number, rate: number) {
    const mouth = e.obj.position.clone().add(new THREE.Vector3(0, -0.4, 2.4));
    if (e.burst > 0 && (e.burstT -= dt) <= 0) {
      e.burst--;
      e.burstT = 0.09;
      const a = e.burst * 0.9;
      this.leadShot(mouth, Math.cos(a) * 2.5, Math.sin(a) * 2.5);
    }
    if (e.fire > 0) return;
    const pattern = e.move = (Math.floor(e.move) + 1) % 6;
    if (pattern === 0) {
      // aimed fan
      for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) this.leadShot(mouth.clone().add(new THREE.Vector3(x, 0, 0)), x * 0.3);
    } else if (pattern === 1) {
      // full ring + aimed centre
      this.leadShot(mouth);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + e.t;
        this.leadShot(mouth, Math.cos(a) * 3.4, Math.sin(a) * 3.4);
      }
    } else if (pattern === 2) {
      // spiral stream
      e.burst = 14;
      e.burstT = 0;
    } else if (pattern === 3) {
      // wall of fire with one safe gap
      const gap = Math.floor(rand(1, 8));
      for (let i = 0; i < 9; i++) {
        if (i === gap || i === gap - 1) continue;
        this.shootAt(mouth, (i / 8 - 0.5) * this.bounds.x * 2, this.pos.y, 0.85);
      }
    } else if (pattern === 4) {
      // cross: diagonals + centre
      this.leadShot(mouth);
      for (const [x, y] of [[3, 3], [3, -3], [-3, 3], [-3, -3]]) this.leadShot(mouth, x, y);
    } else {
      // shotgun cone + slow homing orbs
      for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) this.leadShot(mouth, x, 0, 1.1);
      for (const x of [-2, 2]) this.leadShot(mouth, x, 0, 0.5);
    }
    e.fire = Math.max(0.65, 1.2 * rate);
  }

  private updateShots(dt: number) {
    this.shots = this.shots.filter((b) => {
      const prevZ = b.mesh.position.z;
      b.mesh.position.addScaledVector(b.v, dt);
      b.life -= dt;
      const q = b.mesh.position;
      for (const e of this.enemies) {
        if (e.preview) continue;
        const p = e.obj.position;
        // swept test along z so fast bolts never tunnel through
        if (p.z + e.r < q.z || p.z - e.r - e.vz * dt > prevZ) continue;
        const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y);
        const hit = e.kind === "boss" ? dx < 5.4 && dy < 0.9 || Math.hypot(dx, dy) < 3 : Math.hypot(dx, dy) < e.r + 0.15;
        if (!hit) continue;
        this.burst(q, 0x6dfff0, 3, 7);
        this.audio.play("hit");
        this.damage(e, 1);
        this.scene.remove(b.mesh);
        return false;
      }
      if (b.life > 0) return true;
      this.scene.remove(b.mesh);
      return false;
    });

    const playing = this.state.phase === "playing";
    this.foeShots = this.foeShots.filter((b) => {
      const p = b.mesh.position;
      const prevZ = p.z;
      p.addScaledVector(b.v, dt);
      b.mesh.rotation.z += dt * 9;
      b.mesh.rotation.y += dt * 7;
      b.life -= dt;
      const crossed = prevZ < 1.6 && p.z > -1.6; // wide window so fast bolts never tunnel past the ship
      const hit = playing && crossed && Math.hypot(p.x - this.pos.x, p.y - this.pos.y) < 0.7;
      if (hit) this.hurt();
      if (!hit && b.life > 0 && p.z < 12) return true;
      this.scene.remove(b.mesh);
      return false;
    });
  }

  private updatePickups(dt: number) {
    this.pickups = this.pickups.filter((pk) => {
      const p = pk.obj.position;
      pk.life -= dt;
      pk.obj.rotation.y = Math.sin(this.time * 3) * 0.7; // spins in place, never drifts
      const got = this.state.phase === "playing" && Math.hypot(p.x - this.pos.x, p.y - this.pos.y) < 1.5;
      if (got) {
        const s = this.state;
        if (pk.type === "heal") s.hp = Math.min(MAX_HP, s.hp + 1);
        else if (pk.type === "bomb") s.bombs = Math.min(5, s.bombs + 1);
        else if (pk.type === "triple") s.triple = 10;
        else if (pk.type === "wing") s.wing = 10;
        else if (pk.type === "shield") s.shield = 6;
        else if (pk.type === "rapid") s.rapid = 8;
        else if (pk.type === "slow") s.slow = 6;
        else s.score2 = 10;
        this.audio.play("power");
        this.popup(
          { heal: "+SHIELD", bomb: "+BOMB", triple: "TRIPLE!", shield: "AEGIS!", wing: "WING!", rapid: "RAPID!", slow: "SLOW-MO!", score: "2X SCORE!" }[pk.type],
          p, "#4dff7a", 0.7,
        );
      }
      pk.obj.visible = pk.life > 3 || Math.floor(pk.life * 8) % 2 === 0; // blinks before vanishing
      if (!got && pk.life > 0) return true;
      this.scene.remove(pk.obj);
      return false;
    });
  }

  private updateBits(dt: number) {
    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    this.bits.forEach((b, i) => {
      b.p.addScaledVector(b.v, dt);
      b.v.multiplyScalar(1 - dt * 2);
      this.dummy.position.copy(b.p);
      this.dummy.scale.setScalar(b.size * (b.life / b.max) * 1.4);
      this.dummy.rotation.set(b.life * 6, b.life * 4, 0);
      this.dummy.updateMatrix();
      this.bitMesh.setMatrixAt(i, this.dummy.matrix);
      this.bitMesh.setColorAt(i, b.color);
    });
    this.bitMesh.count = this.bits.length;
    this.bitMesh.instanceMatrix.needsUpdate = true;
    if (this.bitMesh.instanceColor) this.bitMesh.instanceColor.needsUpdate = true;
  }

  private emit() {
    const boss = this.enemies.find((e) => e.kind === "boss");
    const hud: Hud = {
      ...this.state,
      theme: this.themeName,
      triple: Math.ceil(this.state.triple),
      shield: Math.ceil(this.state.shield),
      bosses: this.bosses,
      ship: this.shipIdx,
      wing: Math.ceil(this.state.wing),
      rapid: Math.ceil(this.state.rapid),
      slow: Math.ceil(this.state.slow),
      score2: Math.ceil(this.state.score2),
      progress: boss ? 100 - Math.ceil((boss.hp / boss.max) * 100) : clamp(Math.round(((this.quota - this.toSpawn - this.enemies.filter((e) => !e.preview).length) / this.quota) * 100), 0, 100),
      boss: boss ? Math.ceil((boss.hp / boss.max) * 100) : null,
    };
    const key = Object.values(hud).join("|");
    if (key !== this.hudKey) {
      this.hudKey = key;
      this.onHud(hud);
    }
  }
}
