import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.66, [ch('position.y', -0.1, -1.9)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('pad-rise', 'pad', 1.05, 0.45, [ch('position.y', -0.75, 0.16)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    seq('hall-rise', 'hall', 1.6, 0.5, [ch('position.y', -1.2, 0.8)],
        { appear: true, sound: { id: 'heavy', rate: 1.05 } }),
    seq('roof-0-fold', 'roof-0', 2.2, 0.3, [ch('rotation.x', -1.35, 0.35)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('roof-1-fold', 'roof-1', 2.32, 0.3, [ch('rotation.x', 1.35, -0.35)],
        { sound: { id: 'servo', rate: 0.98, at: 0 } }),
    seq('stack-0-rise', 'stack-0', 2.45, 0.45, [ch('position.y', 0.6, 1.55)],
        { appear: true, sound: { id: 'piece', rate: 0.95 } }),
    seq('hopper-rise', 'hopper', 2.6, 0.35, [ch('position.y', -0.4, 0.67)], { appear: true }),
    seq('stack-1-screw', 'stack-1', 2.95, 0.4,
        [ch('position.y', 1.5, 2.35), ch('rotation.y', 0, 2 * TAU)],
        { appear: true, sound: { id: 'piece', rate: 1.1 } }),
    seq('chute-swing', 'chute', 3.3, 0.4, [ch('rotation.z', 1.3, -0.5)]),
    seq('crown-screw', 'crown', 3.4, 0.5,
        [ch('position.y', 0.7, 2.62), ch('rotation.y', 0, -2 * TAU)], { appear: true }),
    seq('vent-0-screw', 'vent-0', 3.8, 0.25,
        [ch('position.y', -0.1, 0.42), ch('rotation.y', 0, 3 * TAU)], { appear: true }),
    seq('vent-1-screw', 'vent-1', 3.9, 0.25,
        [ch('position.y', -0.1, 0.42), ch('rotation.y', 0, -3 * TAU)], { appear: true }),
    seq('slab-reseal', 'slab', 3.05, 0.4, [ch('position.y', -1.9, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('latch', 'hall', 4.3, 0.12, [ch('position.y', 0.8, 0.76)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('slab-reopen', 'slab', 1.0, 0.4, [ch('position.y', -0.1, -1.9)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('vent-0-unscrew', 'vent-0', 0.05, 0.25,
        [ch('position.y', 0.42, -0.1), ch('rotation.y', 3 * TAU, 0)], { vanish: true }),
    seq('vent-1-unscrew', 'vent-1', 0.15, 0.25,
        [ch('position.y', 0.42, -0.1), ch('rotation.y', -3 * TAU, 0)], { vanish: true }),
    seq('chute-fold', 'chute', 0.2, 0.35, [ch('rotation.z', -0.5, 1.3)]),
    seq('crown-unscrew', 'crown', 0.3, 0.5,
        [ch('position.y', 2.62, 0.7), ch('rotation.y', -2 * TAU, 0)], { vanish: true }),
    seq('stack-1-unscrew', 'stack-1', 0.85, 0.35,
        [ch('position.y', 2.35, 1.5), ch('rotation.y', 2 * TAU, 0)],
        { vanish: true, sound: { id: 'stow', rate: 1.1 } }),
    seq('stack-0-sink', 'stack-0', 1.25, 0.4, [ch('position.y', 1.55, 0.6)],
        { vanish: true, sound: { id: 'stow', rate: 1.0 } }),
    seq('roof-0-unfold', 'roof-0', 1.3, 0.3, [ch('rotation.x', 0.35, -1.35)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('roof-1-unfold', 'roof-1', 1.42, 0.3, [ch('rotation.x', -0.35, 1.35)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('hopper-sink', 'hopper', 1.7, 0.3, [ch('position.y', 0.67, -0.4)], { vanish: true }),
    seq('hall-sink', 'hall', 2.0, 0.5, [ch('position.y', 0.76, -1.2)],
        { vanish: true, sound: { id: 'stow', rate: 0.92, at: 0 } }),
    seq('pad-sink', 'pad', 2.6, 0.4, [ch('position.y', 0.16, -0.75)],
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

export function createCoalFactory({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#9c978a', dark: '#635d54', led: [0x2a1505, 0xff8c22] });
  const root = new THREE.Group();
  root.name = 'coalfactory';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.14, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const pad = new THREE.Mesh(chamferBox(THREE, 3.0, 0.35, 2.0), mat.metal);
  pad.position.y = 0.16;
  root.add(add('pad', 'pad', 0, pad, [0, -0.9, 0]));

  const hall = new THREE.Group();
  hall.add(new THREE.Mesh(chamferBox(THREE, 2.4, 0.9, 1.5), mat.dark));
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.73, 0);
  gableShape.lineTo(0.73, 0);
  gableShape.lineTo(0, 0.27);
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.36, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-1.18, 0.45, 0);
  hall.add(new THREE.Mesh(gableGeo, mat.dark));
  const door = new THREE.Mesh(chamferBox(THREE, 0.5, 0.62, 0.04), mat.hazard);
  door.position.set(0.6, -0.14, 0.765);
  const windows = new THREE.Mesh(chamferBox(THREE, 1.3, 0.2, 0.03), mat.led);
  windows.position.set(-0.35, 0.12, 0.77);
  const windowsBack = new THREE.Mesh(chamferBox(THREE, 1.6, 0.2, 0.03), mat.led);
  windowsBack.position.set(0, 0.12, -0.77);
  hall.add(door, windows, windowsBack);
  hall.position.set(-0.25, 0.76, 0);
  root.add(add('hall', 'hall', 0, hall, [0, 1.1, 0]));

  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.72, 0);
    pivot.rotation.x = i ? -0.35 : 0.35;
    const panel = new THREE.Mesh(chamferBox(THREE, 2.44, 0.05, 0.9), mat.metal);
    panel.position.z = side * 0.45;
    pivot.add(panel);
    hall.add(pivot);
    add(`roof-${i}`, 'roof', i, pivot, [0, 0.7, side * 0.9]);
  }

  const stack0 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.1, 16), mat.metal);
  stack0.position.set(-0.85, 1.55, -0.35);
  root.add(add('stack-0', 'stack', 0, stack0, [0, 1.5, 0]));

  const stack1 = new THREE.Group();
  stack1.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.0, 14), mat.dark));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat.beacon);
  beacon.position.y = 0.55;
  stack1.add(beacon);
  stack1.position.set(-0.85, 2.35, -0.35);
  root.add(add('stack-1', 'stack', 1, stack1, [0, 2.3, 0]));

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18),
                               [mat.hazard, mat.dark, mat.dark]);
  crown.position.set(-0.85, 2.62, -0.35);
  root.add(add('crown', 'crown', 0, crown, [1.2, 0.5, 0]));

  const hopper = new THREE.Group();
  hopper.add(new THREE.Mesh(chamferBox(THREE, 0.7, 0.7, 0.9), mat.metal));
  const lip = new THREE.Mesh(chamferBox(THREE, 0.76, 0.12, 0.96), mat.hazard);
  lip.position.y = 0.34;
  hopper.add(lip);
  hopper.position.set(1.05, 0.67, 0);
  root.add(add('hopper', 'hopper', 0, hopper, [1.4, 0.3, 0]));

  const chute = new THREE.Group();
  chute.position.set(0.35, 0.35, 0);
  chute.rotation.z = -0.5;
  const arm = new THREE.Mesh(chamferBox(THREE, 1.1, 0.08, 0.4), mat.dark);
  arm.position.x = 0.55;
  const belt = new THREE.Mesh(chamferBox(THREE, 1.0, 0.03, 0.3), mat.led);
  belt.position.set(0.55, 0.06, 0);
  chute.add(arm, belt);
  hopper.add(chute);
  add('chute', 'chute', 0, chute, [0.9, 0.4, 0]);

  for (let i = 0; i < 2; i++) {
    const vent = new THREE.Group();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 10), mat.metal);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 6), mat.dark);
    cap.position.y = 0.11;
    vent.add(pipe, cap);
    vent.position.set(i ? 0.4 : -1.3, 0.42, 0.85);
    root.add(add(`vent-${i}`, 'vent', i, vent, [i ? 0.7 : -0.7, 0.4, 0.9]));
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['hall', 'pad', 'stack-0', 'stack-1'],
  });

  const rig = createRig({
    name: 'coalfactory',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0
        : 1.0 + Math.sin(clock * 7) * 0.25 + Math.sin(clock * 13) * 0.15;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 3.5) > 0.3 ? 2.2 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createCoalFactory;
