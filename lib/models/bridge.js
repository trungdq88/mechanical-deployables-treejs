import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.62, [ch('position.y', -0.1, -1.6)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('pier-rise', 'pier', 1.0, 0.5, [ch('position.y', -0.85, 0.24)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    seq('slab-reseal', 'slab', 1.6, 0.4, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('deck-0-unfold', 'deck-0', 2.1, 0.6, [ch('rotation.z', 1.5, 0.03)],
        { sound: { id: 'heavy', rate: 0.85 } }),
    seq('deck-1-unfold', 'deck-1', 2.35, 0.6, [ch('rotation.z', -1.5, -0.03)],
        { sound: { id: 'heavy', rate: 0.9 } }),
    seq('rail-0-raise', 'rail-0', 3.05, 0.3, [ch('rotation.x', 1.5, 0)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('rail-1-raise', 'rail-1', 3.15, 0.3, [ch('rotation.x', -1.5, 0)]),
    seq('rail-2-raise', 'rail-2', 3.25, 0.3, [ch('rotation.x', 1.5, 0)],
        { sound: { id: 'servo', rate: 0.97, at: 0 } }),
    seq('rail-3-raise', 'rail-3', 3.35, 0.3, [ch('rotation.x', -1.5, 0)]),
    seq('lamp-0-screw', 'lamp-0', 3.6, 0.3,
        [ch('position.y', 0.2, 0.78), ch('rotation.y', 0, 3 * TAU)], { appear: true }),
    seq('lamp-1-screw', 'lamp-1', 3.7, 0.3,
        [ch('position.y', 0.2, 0.78), ch('rotation.y', 0, -3 * TAU)], { appear: true }),
    seq('deck-1-settle', 'deck-1', 4.0, 0.12, [ch('rotation.z', -0.03, 0)]),
    seq('latch', 'deck-0', 4.3, 0.12, [ch('rotation.z', 0.03, 0)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('lamp-0-unscrew', 'lamp-0', 0.05, 0.3,
        [ch('position.y', 0.78, 0.2), ch('rotation.y', 3 * TAU, 0)], { vanish: true }),
    seq('lamp-1-unscrew', 'lamp-1', 0.12, 0.3,
        [ch('position.y', 0.78, 0.2), ch('rotation.y', -3 * TAU, 0)], { vanish: true }),
    seq('rail-0-lower', 'rail-0', 0.3, 0.3, [ch('rotation.x', 0, 1.5)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('rail-1-lower', 'rail-1', 0.4, 0.3, [ch('rotation.x', 0, -1.5)]),
    seq('rail-2-lower', 'rail-2', 0.5, 0.3, [ch('rotation.x', 0, 1.5)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('rail-3-lower', 'rail-3', 0.6, 0.3, [ch('rotation.x', 0, -1.5)]),
    seq('deck-1-fold', 'deck-1', 0.95, 0.55, [ch('rotation.z', 0, -1.5)],
        { sound: { id: 'stow', rate: 0.95, at: 0 } }),
    seq('deck-0-fold', 'deck-0', 1.2, 0.55, [ch('rotation.z', 0, 1.5)],
        { sound: { id: 'stow', rate: 0.9, at: 0 } }),
    seq('slab-reopen', 'slab', 1.5, 0.4, [ch('position.y', -0.1, -1.6)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('pier-sink', 'pier', 2.0, 0.5, [ch('position.y', 0.24, -0.85)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 2.6, 0.56, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.21, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.21, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createBridge({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#9a9488', dark: '#5f5b52', led: [0x2a1c05, 0xffc25e] });
  const root = new THREE.Group();
  root.name = 'bridge';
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

  const pier = new THREE.Group();
  pier.add(new THREE.Mesh(chamferBox(THREE, 1.1, 0.5, 1.3), mat.metal));
  const stripe = new THREE.Mesh(chamferBox(THREE, 1.12, 0.12, 1.32), mat.hazard);
  stripe.position.y = 0.12;
  pier.add(stripe);
  pier.position.y = 0.24;
  root.add(add('pier', 'pier', 0, pier, [0, -0.9, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const hinge = new THREE.Group();
    hinge.position.set(sx * 0.55, 0.25, 0);
    hinge.rotation.z = 0;
    const panel = new THREE.Mesh(chamferBox(THREE, 1.74, 0.08, 1.1), mat.metal);
    panel.position.x = sx * 0.87;
    const tread = new THREE.Mesh(chamferBox(THREE, 1.6, 0.02, 0.9), mat.dark);
    tread.position.set(sx * 0.87, 0.05, 0);
    hinge.add(panel, tread);
    pier.add(hinge);
    add(`deck-${i}`, 'deck', i, hinge, [sx * 1.4, 0.5, 0]);

    for (let r = 0; r < 2; r++) {
      const rz = r ? -1 : 1;
      const railPivot = new THREE.Group();
      railPivot.position.set(sx * 0.87, 0.04, rz * 0.52);
      const rail = new THREE.Mesh(chamferBox(THREE, 1.6, 0.16, 0.04), mat.dark);
      rail.position.y = 0.08;
      const glow = new THREE.Mesh(chamferBox(THREE, 1.5, 0.03, 0.06), mat.led);
      glow.position.y = 0.14;
      railPivot.add(rail, glow);
      hinge.add(railPivot);
      add(`rail-${i * 2 + r}`, 'rail', i * 2 + r, railPivot,
          [sx * 0.8, 0.3, rz * 0.6]);
    }
  }

  for (let i = 0; i < 2; i++) {
    const sz = i ? -1 : 1;
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 8), mat.dark);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat.beacon);
    bulb.position.y = 0.36;
    lamp.add(post, bulb);
    lamp.position.set(0, 0.78, sz * 0.5);
    root.add(add(`lamp-${i}`, 'lamp', i, lamp, [0, 0.6, sz * 0.9]));
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['pier', 'deck-0', 'deck-1'],
  });

  const rig = createRig({
    name: 'bridge',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.0 + Math.sin(clock * 2.0) * 0.3;
      mat.beacon.emissiveIntensity = dead ? 0 : 1.6 + Math.sin(clock * 1.6) * 0.5;
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createBridge;
