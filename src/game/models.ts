// Low-poly, cel-shaded models with inked comic outlines.
import * as THREE from "three";

const ramp = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

const toonCache = new Map<string, THREE.MeshToonMaterial>();
export function toon(color: number, emissive = 0) {
  const key = `${color}-${emissive}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, emissive, gradientMap: ramp });
    toonCache.set(key, m);
  }
  return m;
}

export const ink = new THREE.MeshBasicMaterial({ color: 0x0a0618, side: THREE.BackSide });
export const flash = new THREE.MeshBasicMaterial({ color: 0xffffff });

/** Mesh with an inverted-hull outline of roughly uniform thickness. */
export function part(
  geo: THREE.BufferGeometry,
  color: number,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  emissive = 0,
  thick = 0.09,
) {
  const mesh = new THREE.Mesh(geo, toon(color, emissive));
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  geo.computeBoundingBox();
  const s = geo.boundingBox!.getSize(new THREE.Vector3());
  const line = new THREE.Mesh(geo, ink);
  line.scale.set((s.x + thick * 2) / s.x, (s.y + thick * 2) / s.y, (s.z + thick * 2) / s.z);
  line.userData.ink = true;
  mesh.add(line);
  return mesh;
}

const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cone = (r: number, h: number, seg = 10) => new THREE.ConeGeometry(r, h, seg);
const ball = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
const cyl = (rt: number, rb: number, h: number, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
const orb = (r: number, sx = 1, sy = 1, sz = 1, d = 2) => new THREE.IcosahedronGeometry(r, d).scale(sx, sy, sz);

const G = {
  // player
  nose: cone(0.42, 1.9), body: box(0.7, 0.45, 1.1), wing: box(2.8, 0.12, 0.7), tip: box(0.18, 0.22, 1.1),
  fin: box(0.1, 0.7, 0.5), canopy: ball(0.3, 1), jet: cone(0.22, 0.9),
  // evil ship parts
  hull: box(0.9, 0.55, 1.5), noseCone: cone(0.38, 1.5, 8), wingBox: box(2.1, 0.14, 0.7), finBox: box(0.12, 0.75, 0.55),
  pod: box(0.45, 0.35, 1.0), cannon: cyl(0.13, 0.18, 1.4, 10), spike: cone(0.18, 0.8, 6), horn: cone(0.14, 0.9, 8),
  cockpit: orb(0.3, 1, 0.75, 1.4), eye: ball(0.16, 1), core: orb(0.42, 1, 1, 1, 1),
  armor: box(1.5, 0.35, 1.1), plate: box(0.7, 0.18, 0.8), blade: cone(0.32, 1.7, 5).scale(1, 1, 0.18),
  needle: cone(0.22, 2.1, 8), bombBay: orb(0.62, 1, 1, 1, 1), ringSpike: cone(0.2, 0.7, 6),
  // rocks & boss
  rock: ball(1.15), pebble: ball(0.45),
  mothHull: orb(2.3, 1.15, 0.8, 0.95), crown: orb(1.2, 1, 0.9, 1), ring: new THREE.TorusGeometry(3.1, 0.28, 8, 28),
  arm: cyl(0.22, 0.42, 2.6, 10), sidePod: orb(0.9, 0.85, 1.15, 1, 1), maw: orb(0.95, 1, 1, 0.6),
};

type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);

/** Point a Y-axis shape (cone, cylinder) along a direction. */
function aim(mesh: THREE.Mesh, x: number, y: number, z: number) {
  mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize());
  return mesh;
}

/** Glowing red cockpit/eye — the evil tell. */
function eye(pos: V3, size = 1) {
  const g = new THREE.Group();
  g.add(part(G.eye, 0xff2e4d, [0, 0, 0], [0, 0, 0], 0x660011, 0.06));
  g.position.set(...pos);
  g.scale.setScalar(size);
  return g;
}

const DARK = 0x17102e; // gunmetal hull
const DARK2 = 0x241640; // armor
const STEEL = 0x3a2a5c;

export const SHIP_NAMES = ["NOVA", "VIPER", "FALCON", "PHANTOM", "TITAN"];
export const SHIP_UNLOCK = [0, 1, 2, 3, 5]; // bosses that must be cleared

export function makeShip(idx: number) {
  const g = new THREE.Group();
  const flame = new THREE.Mesh(G.jet, new THREE.MeshBasicMaterial({ color: 0xffb020 }));
  flame.rotation.x = Math.PI / 2;
  flame.position.z = 1.55;
  if (idx === 0) {
    g.add(
      part(G.nose, 0xf4f1ff, [0, 0, -0.7], [-Math.PI / 2, 0, 0]),
      part(G.body, 0xff3d6e, [0, 0, 0.55]),
      part(G.wing, 0x2ec5ff, [0, -0.08, 0.6]),
      part(G.tip, 0xffd23f, [1.45, 0, 0.45]),
      part(G.tip, 0xffd23f, [-1.45, 0, 0.45]),
      part(G.fin, 0xffd23f, [0, 0.5, 0.85]),
      part(G.canopy, 0x39ffd0, [0, 0.3, 0.1], [0, 0, 0], 0x0a5a48),
    );
  } else if (idx === 1) {
    g.add(
      part(G.nose, 0x1a1a2e, [0, 0, -0.7], [-Math.PI / 2, 0, 0]),
      part(G.body, 0x2f9e44, [0, 0, 0.55]),
      part(G.wing, 0x1a1a2e, [0, -0.08, 0.6]),
      part(G.tip, 0xffe14a, [1.45, 0, 0.45]),
      part(G.tip, 0xffe14a, [-1.45, 0, 0.45]),
      part(G.fin, 0x2f9e44, [0.6, 0.45, 0.85]),
      part(G.fin, 0x2f9e44, [-0.6, 0.45, 0.85]),
      part(G.canopy, 0xff2e4d, [0, 0.3, 0.1], [0, 0, 0], 0x660011),
    );
  } else if (idx === 2) {
    g.add(
      part(G.nose, 0xf4f1ff, [0, 0, -0.7], [-Math.PI / 2, 0, 0]),
      part(G.body, 0x2e7bff, [0, 0, 0.55]),
      part(G.wing, 0xf4f1ff, [0, -0.08, 0.6], [0, -0.35, 0]),
      part(G.tip, 0xff3d6e, [1.45, 0, 0.45]),
      part(G.tip, 0xff3d6e, [-1.45, 0, 0.45]),
      part(G.fin, 0x2e7bff, [0, 0.5, 0.85]),
      part(G.canopy, 0x6dfff0, [0, 0.3, 0.1], [0, 0, 0], 0x0a5a48),
    );
  } else if (idx === 3) {
    g.add(
      part(G.nose, 0x1a1a2e, [0, 0, -0.7], [-Math.PI / 2, 0, 0]),
      part(G.body, 0x3a2a5c, [0, 0, 0.55]),
      part(G.wing, 0x1a1a2e, [0, -0.08, 0.6], [0, 0.3, 0]),
      part(G.tip, 0xd24dff, [1.45, 0, 0.45]),
      part(G.tip, 0xd24dff, [-1.45, 0, 0.45]),
      part(G.fin, 0xd24dff, [0, 0.5, 0.85]),
      part(G.canopy, 0xff2e4d, [0, 0.3, 0.1], [0, 0, 0], 0x660011),
      part(new THREE.ConeGeometry(0.15, 0.8, 4), 0xd24dff, [0.5, 0.6, 0.5], [0, 0, -0.4], 0x440066),
      part(new THREE.ConeGeometry(0.15, 0.8, 4), 0xd24dff, [-0.5, 0.6, 0.5], [0, 0, 0.4], 0x440066),
    );
  } else {
    g.add(
      part(G.nose, 0xfff4c2, [0, 0, -0.7], [-Math.PI / 2, 0, 0]),
      part(G.body, 0xff8a2a, [0, 0, 0.55]),
      part(new THREE.BoxGeometry(3.4, 0.16, 0.8), 0xffd23f, [0, -0.08, 0.6]),
      part(G.tip, 0xff3d6e, [1.7, 0, 0.45]),
      part(G.tip, 0xff3d6e, [-1.7, 0, 0.45]),
      part(G.fin, 0xffd23f, [0, 0.5, 0.85]),
      part(G.canopy, 0x6dfff0, [0, 0.3, 0.1], [0, 0, 0], 0x0a5a48),
      part(new THREE.BoxGeometry(0.4, 0.4, 1.0), 0x1a1a2e, [1.1, 0, 0.3], [0, 0, 0], 0),
      part(new THREE.BoxGeometry(0.4, 0.4, 1.0), 0x1a1a2e, [-1.1, 0, 0.3], [0, 0, 0], 0),
    );
  }
  g.add(flame);
  return { group: g, flame };
}

export function makePlayer() {
  return makeShip(0);
}

export type Kind = "drone" | "fighter" | "bomber" | "gunship" | "lancer" | "rock" | "boss";

/** c = [primary, secondary, tertiary] — taken from the current wave theme. */
export function makeEnemy(kind: Kind, c: [number, number, number]) {
  const g = new THREE.Group();
  const [a, b, d] = c;
  if (kind === "drone") {
    // small interceptor: dart hull, side pods, red eye
    g.add(
      part(G.hull, DARK),
      part(G.noseCone, DARK2, [0, 0, 1.05], [Math.PI / 2, 0, 0]),
      part(G.pod, STEEL, [0.75, -0.05, 0.1]),
      part(G.pod, STEEL, [-0.75, -0.05, 0.1]),
      part(G.finBox, a, [0, 0.45, -0.35]),
      eye([0, 0.18, 0.85], 1.1),
      aim(part(G.spike, d, [0.45, 0.35, 0.4]), 0.5, 0.5, 0.5),
      aim(part(G.spike, d, [-0.45, 0.35, 0.4]), -0.5, 0.5, 0.5),
    );
  } else if (kind === "fighter") {
    // sleek arrowhead with swept wings and a red cockpit
    g.add(
      part(G.noseCone, DARK, [0, 0, 0.85], [Math.PI / 2, 0, 0]),
      part(G.hull, DARK2, [0, 0, -0.2]),
      part(G.wingBox, STEEL, [0.95, 0, -0.35], [0, -0.5, 0]),
      part(G.wingBox, STEEL, [-0.95, 0, -0.35], [0, 0.5, 0]),
      part(G.cockpit, 0xff2e4d, [0, 0.28, 0.15], [0, 0, 0], 0x660011),
      part(G.finBox, a, [0, 0.5, -0.55]),
      aim(part(G.spike, d, [1.55, 0.1, -0.6]), 1, 0.1, -0.5),
      aim(part(G.spike, d, [-1.55, 0.1, -0.6]), -1, 0.1, -0.5),
    );
  } else if (kind === "bomber") {
    // bulky armored bomber with a glowing bomb bay
    g.add(
      part(G.armor, DARK, [0, 0, 0]),
      part(G.bombBay, d, [0, -0.05, 0.55], [0, 0, 0], 0x33000a),
      part(G.cockpit, 0xff2e4d, [0, 0.42, 0.35], [0, 0, 0], 0x660011),
      part(G.pod, STEEL, [0.95, 0, -0.2]),
      part(G.pod, STEEL, [-0.95, 0, -0.2]),
      aim(part(G.spike, a, [0.7, 0.5, 0.2]), 0.7, 0.6, 0.2),
      aim(part(G.spike, a, [-0.7, 0.5, 0.2]), -0.7, 0.6, 0.2),
      aim(part(G.spike, a, [0, -0.6, 0.2]), 0, -0.7, 0.2),
      aim(part(G.spike, a, [0, 0.5, -0.7]), 0, 0.5, -0.7),
    );
  } else if (kind === "gunship") {
    // heavy gunship: armored plates, twin cannons, red core
    g.add(
      part(G.armor, DARK, [0, 0, 0]),
      part(G.plate, DARK2, [0, 0.45, 0.2]),
      part(G.plate, DARK2, [0, -0.45, 0.2]),
      part(G.core, 0xff2e4d, [0, 0, 0.75], [0, 0, 0], 0x660011),
      aim(part(G.cannon, STEEL, [0.55, -0.1, 1.1]), 0, 0, 1),
      aim(part(G.cannon, STEEL, [-0.55, -0.1, 1.1]), 0, 0, 1),
      part(G.finBox, b, [0, 0.65, -0.45]),
      aim(part(G.horn, a, [0.8, 0.55, -0.3]), 0.6, 0.7, -0.3),
      aim(part(G.horn, a, [-0.8, 0.55, -0.3]), -0.6, 0.7, -0.3),
    );
  } else if (kind === "lancer") {
    // long needle sniper with scythe blades
    g.add(
      part(G.needle, DARK, [0, 0, 0.9], [Math.PI / 2, 0, 0]),
      part(G.hull, DARK2, [0, 0, -0.35]),
      part(G.blade, STEEL, [0.9, 0.1, -0.3], [0, -0.4, 0]),
      part(G.blade, STEEL, [-0.9, 0.1, -0.3], [0, 0.4, 0]),
      part(G.cockpit, 0xff2e4d, [0, 0.25, 0.25], [0, 0, 0], 0x660011),
      part(G.finBox, a, [0, 0.45, -0.7]),
      eye([0, 0.05, 1.65], 0.9),
    );
  } else if (kind === "rock") {
    g.add(part(G.rock, 0x4a3a52), part(G.pebble, 0x6a4a5c, [0.75, 0.55, 0.3]), part(G.pebble, 0x3a2a44, [-0.7, -0.5, 0.5]));
  } else {
    // evil mothership (child 1 must stay the spinning ring)
    const ring = new THREE.Group();
    ring.add(part(G.ring, a, [0, 0, 0], [0, 0, 0], 0, 0.14));
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2;
      ring.add(aim(part(G.ringSpike, 0xffd23f, [Math.cos(t) * 3.55, Math.sin(t) * 3.55, 0]), Math.cos(t), Math.sin(t), 0));
    }
    g.add(part(G.mothHull, DARK, [0, 0, 0], [0, 0, 0], 0, 0.16), ring);
    g.add(part(G.crown, DARK2, [0, 1.7, 0]), part(G.maw, 0x2a0a1a, [0, -0.45, 1.85]), eye([0, 0.45, 2.15], 3.6));
    for (const s of [-1, 1]) {
      g.add(
        aim(part(G.arm, STEEL, [s * 3.3, 0, 0]), s, 0, 0),
        part(G.sidePod, DARK2, [s * 4.8, 0, 0.2]),
        eye([s * 4.8, 0.15, 1.2], 1.8),
        aim(part(G.cannon, a, [s * 4.5, -0.9, 1.2]), -s * 0.2, -0.2, 1),
        aim(part(G.horn, 0xffd23f, [s * 1, -1.2, 2]), -s * 0.35, -0.15, 1),
        aim(part(G.spike, d, [s * 0.8, -1.6, 0]), s * 0.2, -1, 0),
        aim(part(G.spike, d, [s * 2, -1.3, 0]), s * 0.4, -0.8, 0),
        aim(part(G.spike, d, [s * 4.8, -0.9, 0]), s * 0.2, -0.8, 0),
      );
    }
  }
  return g;
}

export function setFlash(group: THREE.Object3D, on: boolean) {
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.ink) return;
    if (on) {
      o.userData.mat ??= o.material;
      o.material = flash;
    } else if (o.userData.mat) o.material = o.userData.mat;
  });
}
