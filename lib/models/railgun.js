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
    seq('ringbase-rise', 'ringbase', 1.0, 0.45, [ch('position.y', -0.65, 0.19)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    ...[0, 1, 2].map((i) =>
      seq(`leg-${i}-swing`, `leg-${i}`, 1.55 + i * 0.12, 0.35,
          [ch('rotation.x', -1.35, 0)],
          { sound: { id: 'servo', rate: 0.88 + i * 0.06, at: 0 } })),
    seq('mount-rise', 'mount', 1.95, 0.4, [ch('position.y', -0.1, 0.64)],
        { appear: true, sound: { id: 'heavy', rate: 1.05 } }),
    seq('yoke-rise', 'yoke', 2.4, 0.35, [ch('position.y', 0.55, 1.09)],
        { appear: true, sound: { id: 'piece', rate: 0.95 } }),
    seq('cradle-ride', 'cradle', 2.85, 0.5, [ch('position.y', -0.9, 1.29)],
        { appear: true, sound: { id: 'piece', rate: 1.05 } }),
    seq('cradle-pitch', 'cradle', 3.4, 0.3, [ch('rotation.z', 0, 0.35)]),
    seq('rail-1-extend', 'rail-1', 3.75, 0.3, [ch('position.x', 0.2, 0.9)],
        { sound: { id: 'piece', rate: 1.2 } }),
    seq('coil-0-screw', 'coil-0', 3.9, 0.25,
        [ch('position.x', 0.15, 0.5), ch('rotation.x', 0, 2 * TAU)]),
    seq('coil-1-screw', 'coil-1', 4.0, 0.25,
        [ch('position.x', 0.3, 0.85), ch('rotation.x', 0, -2 * TAU)]),
    seq('slab-reseal', 'slab', 3.45, 0.4, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('latch', 'cradle', 4.3, 0.12, [ch('position.y', 1.29, 1.25)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('slab-reopen', 'slab', 0.4, 0.4, [ch('position.y', -0.1, -1.7)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('coil-0-unscrew', 'coil-0', 0.05, 0.25,
        [ch('position.x', 0.5, 0.15), ch('rotation.x', 2 * TAU, 0)]),
    seq('coil-1-unscrew', 'coil-1', 0.12, 0.25,
        [ch('position.x', 0.85, 0.3), ch('rotation.x', -2 * TAU, 0)]),
    seq('rail-1-retract', 'rail-1', 0.3, 0.3, [ch('position.x', 0.9, 0.2)]),
    seq('cradle-unpitch', 'cradle', 0.65, 0.3, [ch('rotation.z', 0.35, 0)]),
    seq('cradle-sink', 'cradle', 1.0, 0.5, [ch('position.y', 1.25, -0.9)],
        { vanish: true, sound: { id: 'stow', rate: 1.05, at: 0 } }),
    seq('yoke-sink', 'yoke', 1.6, 0.35, [ch('position.y', 1.09, 0.55)],
        { vanish: true, sound: { id: 'stow', rate: 1.0 } }),
    seq('mount-sink', 'mount', 2.05, 0.4, [ch('position.y', 0.64, -0.1)],
        { vanish: true, sound: { id: 'stow', rate: 0.92 } }),
    ...[0, 1, 2].map((i) =>
      seq(`leg-${i}-fold`, `leg-${i}`, 2.1 + i * 0.1, 0.3,
          [ch('rotation.x', 0, -1.35)],
          { sound: { id: 'servo', rate: 0.82 + i * 0.05, at: 0 } })),
    seq('ringbase-sink', 'ringbase', 2.6, 0.4, [ch('position.y', 0.19, -0.65)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 3.1, 0.56, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.7, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.7, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createRailgun({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#879489', dark: '#525d55', led: [0x03202a, 0x2ee6ff] });
  const root = new THREE.Group();
  root.name = 'railgun';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.84, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const ringbase = new THREE.Group();
  ringbase.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.55, 0.4, 26), mat.metal));
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 8, 32).rotateX(Math.PI / 2), mat.led);
  trim.position.y = 0.21;
  ringbase.add(trim);
  ringbase.position.y = 0.19;
  root.add(add('ringbase', 'base', 0, ringbase, [0, -0.9, 0]));

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    ringbase.add(holder);
    const pivot = new THREE.Group();
    pivot.position.set(1.35, 0.05, 0);
    pivot.rotation.y = Math.PI / 2;
    holder.add(pivot);
    const arm = new THREE.Mesh(chamferBox(THREE, 0.2, 0.12, 0.7), mat.dark);
    arm.position.z = 0.32;
    const foot = new THREE.Mesh(chamferBox(THREE, 0.3, 0.09, 0.26), mat.hazard);
    foot.position.set(0, -0.18, 0.62);
    pivot.add(arm, foot);
    add(`leg-${i}`, 'leg', i, pivot, [Math.cos(a) * 1.1, 0.3, -Math.sin(a) * 1.1]);
  }

  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.5, 20), mat.dark);
  mount.position.y = 0.64;
  root.add(add('mount', 'mount', 0, mount, [0, 0.8, 0]));

  const yoke = new THREE.Group();
  yoke.add(new THREE.Mesh(chamferBox(THREE, 0.9, 0.4, 0.6), mat.metal));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat.beacon);
  bulb.position.set(-0.38, 0.26, 0);
  yoke.add(bulb);
  yoke.position.y = 1.09;
  root.add(add('yoke', 'yoke', 0, yoke, [0, 1.2, 0]));

  const cradle = new THREE.Group();
  const rail0 = new THREE.Mesh(chamferBox(THREE, 1.2, 0.18, 0.3), mat.metal);
  rail0.position.x = 0.35;
  const counter = new THREE.Mesh(chamferBox(THREE, 0.45, 0.3, 0.4), mat.dark);
  counter.position.x = -0.5;
  cradle.add(rail0, counter);
  cradle.position.y = 1.25;
  root.add(add('cradle', 'cradle', 0, cradle, [0, 1.5, 0]));

  const rail1 = new THREE.Group();
  rail1.add(new THREE.Mesh(chamferBox(THREE, 1.1, 0.12, 0.22), mat.dark));
  const muzzle = new THREE.Mesh(chamferBox(THREE, 0.1, 0.2, 0.28), mat.hazard);
  muzzle.position.x = 0.55;
  rail1.add(muzzle);
  rail1.position.set(0.9, 0.045, 0);
  cradle.add(rail1);
  add('rail-1', 'rail', 0, rail1, [1.4, 0.3, 0]);

  for (let i = 0; i < 2; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.05, 8, 18).rotateY(Math.PI / 2),
                                mat.led);
    coil.position.set(i ? 0.85 : 0.5, 0.03, 0);
    cradle.add(coil);
    add(`coil-${i}`, 'coil', i, coil, [0.5 + i * 0.3, 0.25, 0]);
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['ringbase', 'mount', 'yoke', 'cradle'],
  });

  const rig = createRig({
    name: 'railgun',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.1 + Math.sin(clock * 5) * 0.5;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 4) > 0.5 ? 2.4 : 0.15);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createRailgun;
