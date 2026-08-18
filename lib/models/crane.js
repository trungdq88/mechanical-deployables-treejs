import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.62, [ch('position.y', -0.1, -1.7)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('chassis-rise', 'chassis', 1.0, 0.5, [ch('position.y', -0.75, 0.19)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    ...[0, 1, 2, 3].map((i) =>
      seq(`outrigger-${i}-swing`, `outrigger-${i}`, 1.6 + i * 0.1, 0.3,
          [ch('rotation.x', -1.3, 0)],
          i % 2 ? {} : { sound: { id: 'servo', rate: 0.88 + i * 0.04, at: 0 } })),
    seq('tower-rise', 'tower', 1.7, 0.5, [ch('position.y', -0.6, 1.34)],
        { appear: true, sound: { id: 'heavy', rate: 1.08 } }),
    seq('slab-reseal', 'slab', 2.3, 0.4, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('cab-rise', 'cab', 2.3, 0.35, [ch('position.y', 1.95, 2.49)],
        { appear: true, sound: { id: 'piece', rate: 1.0 } }),
    seq('jib-unfold', 'jib', 2.8, 0.6, [ch('rotation.z', -1.45, 0.03)],
        { sound: { id: 'heavy', rate: 1.15 } }),
    seq('counterjib-unfold', 'counterjib', 3.0, 0.5, [ch('rotation.z', 1.45, 0)],
        { sound: { id: 'piece', rate: 0.9 } }),
    seq('hook-trolley', 'hook', 3.6, 0.4, [ch('position.x', 0.3, 1.7)],
        { sound: { id: 'servo', rate: 1.05, at: 0 } }),
    seq('latch', 'jib', 4.35, 0.12, [ch('rotation.z', 0.03, 0)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('hook-return', 'hook', 0.05, 0.4, [ch('position.x', 1.7, 0.3)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('counterjib-fold', 'counterjib', 0.5, 0.5, [ch('rotation.z', 0, 1.45)],
        { sound: { id: 'stow', rate: 1.0, at: 0 } }),
    seq('jib-fold', 'jib', 0.7, 0.6, [ch('rotation.z', 0, -1.45)],
        { sound: { id: 'stow', rate: 1.05, at: 0 } }),
    seq('cab-sink', 'cab', 1.4, 0.35, [ch('position.y', 2.49, 1.95)],
        { vanish: true, sound: { id: 'stow', rate: 1.1 } }),
    seq('slab-reopen', 'slab', 1.5, 0.4, [ch('position.y', -0.1, -1.7)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('tower-sink', 'tower', 1.9, 0.5, [ch('position.y', 1.34, -0.6)],
        { vanish: true, sound: { id: 'stow', rate: 0.95, at: 0 } }),
    ...[0, 1, 2, 3].map((i) =>
      seq(`outrigger-${i}-fold`, `outrigger-${i}`, 2.0 + i * 0.08, 0.3,
          [ch('rotation.x', 0, -1.3)],
          i % 2 ? {} : { sound: { id: 'servo', rate: 0.82 + i * 0.04, at: 0 } })),
    seq('chassis-sink', 'chassis', 2.55, 0.5, [ch('position.y', 0.19, -0.75)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 3.15, 0.56, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.76, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.76, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createCrane({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#98938a', dark: '#5c5850', led: [0x2a1505, 0xffb347] });
  const root = new THREE.Group();
  root.name = 'crane';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.74, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const chassis = new THREE.Group();
  chassis.add(new THREE.Mesh(chamferBox(THREE, 1.6, 0.4, 1.2), mat.metal));
  const skirt = new THREE.Mesh(chamferBox(THREE, 1.62, 0.1, 1.22), mat.hazard);
  skirt.position.y = -0.1;
  chassis.add(skirt);
  chassis.position.y = 0.19;
  root.add(add('chassis', 'chassis', 0, chassis, [0, -0.9, 0]));

  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? -1 : 1;
    const sz = i < 2 ? 1 : -1;
    const holder = new THREE.Group();
    holder.position.set(sx * 0.7, -0.05, sz * 0.55);
    holder.rotation.y = sz > 0 ? 0 : Math.PI;
    chassis.add(holder);
    const pivot = new THREE.Group();
    const arm = new THREE.Mesh(chamferBox(THREE, 0.14, 0.1, 0.5), mat.dark);
    arm.position.z = 0.24;
    const foot = new THREE.Mesh(chamferBox(THREE, 0.22, 0.08, 0.2), mat.hazard);
    foot.position.set(0, -0.07, 0.44);
    pivot.add(arm, foot);
    holder.add(pivot);
    add(`outrigger-${i}`, 'outrigger', i, pivot, [sx * 0.9, 0.3, sz * 0.9]);
  }

  const tower = new THREE.Group();
  tower.add(new THREE.Mesh(chamferBox(THREE, 0.42, 1.9, 0.42), mat.metal));
  const stripe = new THREE.Mesh(chamferBox(THREE, 0.44, 0.3, 0.44), mat.hazard);
  stripe.position.y = -0.75;
  tower.add(stripe);
  tower.position.y = 1.34;
  root.add(add('tower', 'tower', 0, tower, [0, 1.2, 0]));

  const cab = new THREE.Group();
  cab.add(new THREE.Mesh(chamferBox(THREE, 0.5, 0.4, 0.45), mat.dark));
  const glass = new THREE.Mesh(chamferBox(THREE, 0.36, 0.18, 0.03), mat.led);
  glass.position.set(0, 0.02, 0.24);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat.beacon);
  beacon.position.y = 0.28;
  cab.add(glass, beacon);
  cab.position.y = 2.49;
  root.add(add('cab', 'cab', 0, cab, [0, 1.4, 0]));

  const jib = new THREE.Group();
  jib.position.set(0.3, 0.1, 0);
  const boom = new THREE.Mesh(chamferBox(THREE, 2.2, 0.15, 0.2), mat.metal);
  boom.position.x = 1.0;
  const nose = new THREE.Mesh(chamferBox(THREE, 0.1, 0.22, 0.22), mat.hazard);
  nose.position.set(2.12, 0, 0);
  jib.add(boom, nose);
  cab.add(jib);
  add('jib', 'arm', 0, jib, [1.4, 0.5, 0]);

  const counterjib = new THREE.Group();
  counterjib.position.set(-0.3, 0.1, 0);
  const tail = new THREE.Mesh(chamferBox(THREE, 0.9, 0.15, 0.25), mat.dark);
  tail.position.x = -0.35;
  const weight = new THREE.Mesh(chamferBox(THREE, 0.3, 0.4, 0.3), mat.hazard);
  weight.position.set(-0.75, -0.12, 0);
  counterjib.add(tail, weight);
  cab.add(counterjib);
  add('counterjib', 'arm', 1, counterjib, [-1.2, 0.4, 0]);

  const hook = new THREE.Group();
  const block = new THREE.Mesh(chamferBox(THREE, 0.16, 0.18, 0.16), mat.dark);
  block.position.y = -0.16;
  const barb = new THREE.Mesh(chamferBox(THREE, 0.1, 0.12, 0.04), mat.led);
  barb.position.y = -0.3;
  hook.add(block, barb);
  hook.position.set(0.3, 0.02, 0);
  jib.add(hook);
  add('hook', 'hook', 0, hook, [0.8, -0.3, 0]);

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['chassis', 'tower', 'cab'],
  });

  const rig = createRig({
    name: 'crane',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.1 + Math.sin(clock * 2.4) * 0.35;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 4.8) > 0.45 ? 2.4 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createCrane;
