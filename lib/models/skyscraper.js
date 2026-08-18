import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;
const TOWER = [
  { w: 1.5, y: 0.86, parked: -1.0 },
  { w: 1.2, y: 1.66, parked: 0.85 },
  { w: 0.95, y: 2.46, parked: 1.65 },
  { w: 0.7, y: 3.26, parked: 2.45 },
];

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.66, [ch('position.y', -0.1, -1.9)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('podium-rise', 'podium', 1.05, 0.42, [ch('position.y', -0.65, 0.24)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    ...TOWER.map((t, i) =>
      seq(`tower-${i}-rise`, `tower-${i}`, 1.6 + i * 0.35, 0.4,
          [ch('position.y', t.parked, t.y)],
          { appear: true, sound: { id: 'heavy', rate: 1 + i * 0.07 } })),
    seq('crown-ride', 'crown', 3.1, 0.5,
        [ch('position.y', 0.7, 3.58), ch('rotation.y', 0, -2 * TAU)], { appear: true }),
    seq('spire-rise', 'spire', 3.5, 0.35, [ch('position.y', 3.3, 4.04)],
        { appear: true, sound: { id: 'piece', rate: 1.1 } }),
    seq('canopy-swing', 'canopy', 3.9, 0.3, [ch('rotation.x', 1.35, 0)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('slab-reseal', 'slab', 2.1, 0.4, [ch('position.y', -1.9, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('latch', 'spire', 4.35, 0.12, [ch('position.y', 4.04, 4.0)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('slab-reopen', 'slab', 1.5, 0.4, [ch('position.y', -0.1, -1.9)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('canopy-fold', 'canopy', 0.05, 0.3, [ch('rotation.x', 0, 1.35)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('spire-sink', 'spire', 0.4, 0.35, [ch('position.y', 4.0, 3.3)],
        { vanish: true, sound: { id: 'stow', rate: 1.15 } }),
    seq('crown-ride-down', 'crown', 0.5, 0.5,
        [ch('position.y', 3.58, 0.7), ch('rotation.y', -2 * TAU, 0)], { vanish: true }),
    ...TOWER.map((t, i) =>
      seq(`tower-${i}-sink`, `tower-${i}`, 1.05 + (3 - i) * 0.35, 0.38,
          [ch('position.y', t.y, t.parked)],
          { vanish: true, sound: { id: 'stow', rate: 1.12 - i * 0.05 } })),
    seq('podium-sink', 'podium', 2.6, 0.4, [ch('position.y', 0.24, -0.65)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 3.1, 0.56, [ch('position.y', -1.9, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.7, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.7, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createSkyscraper({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#8f99a5', dark: '#596170', led: [0x0b2030, 0x66ccff] });
  const root = new THREE.Group();
  root.name = 'skyscraper';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.04, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const podium = new THREE.Group();
  podium.add(new THREE.Mesh(chamferBox(THREE, 2.2, 0.5, 2.2), mat.metal));
  const gate = new THREE.Mesh(chamferBox(THREE, 0.7, 0.34, 0.04), mat.hazard);
  gate.position.set(0, -0.04, 1.115);
  podium.add(gate);
  podium.position.y = 0.24;
  root.add(add('podium', 'podium', 0, podium, [0, -0.9, 0]));

  TOWER.forEach((t, i) => {
    const section = new THREE.Group();
    section.add(new THREE.Mesh(chamferBox(THREE, t.w, 0.85, t.w), i % 2 ? mat.dark : mat.metal));
    for (const sz of [1, -1]) {
      const strip = new THREE.Mesh(chamferBox(THREE, t.w * 0.7, 0.5, 0.03), mat.led);
      strip.position.set(0, 0, sz * (t.w / 2 + 0.015));
      section.add(strip);
    }
    section.position.y = t.y;
    root.add(add(`tower-${i}`, 'tower', i, section, [0, 0.8 + i * 0.6, 0]));
  });

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 18),
                               [mat.hazard, mat.dark, mat.dark]);
  crown.position.y = 3.58;
  root.add(add('crown', 'crown', 0, crown, [1.2, 0.5, 0]));

  const spire = new THREE.Group();
  spire.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 8), mat.metal));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat.beacon);
  beacon.position.y = 0.4;
  spire.add(beacon);
  spire.position.y = 4.0;
  root.add(add('spire', 'spire', 0, spire, [0, 1.2, 0]));

  const canopy = new THREE.Group();
  canopy.position.set(0, 0.25, 1.1);
  const roof = new THREE.Mesh(chamferBox(THREE, 0.9, 0.05, 0.55), mat.hazard);
  roof.position.z = 0.29;
  canopy.add(roof);
  podium.add(canopy);
  add('canopy', 'canopy', 0, canopy, [0, 0.4, 1.0]);

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['podium', 'tower-0', 'tower-1', 'tower-2', 'tower-3'],
  });

  const rig = createRig({
    name: 'skyscraper',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 0.9 + Math.sin(clock * 1.6) * 0.3;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 2.6) > 0.2 ? 2.2 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createSkyscraper;
