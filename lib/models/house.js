import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.62, [ch('position.y', -0.1, -1.8)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('footing-rise', 'footing', 1.0, 0.4, [ch('position.y', -0.6, 0.14)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    seq('cabin-rise', 'cabin', 1.5, 0.5, [ch('position.y', -1.15, 0.72)],
        { appear: true, sound: { id: 'heavy', rate: 1.05 } }),
    seq('roof-0-fold', 'roof-0', 2.1, 0.3, [ch('rotation.x', -1.35, 0.55)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('roof-1-fold', 'roof-1', 2.22, 0.3, [ch('rotation.x', 1.35, -0.55)],
        { sound: { id: 'servo', rate: 0.97, at: 0 } }),
    seq('chimney-rise', 'chimney', 2.6, 0.4, [ch('position.y', 0.5, 1.35)],
        { appear: true, sound: { id: 'piece', rate: 0.95 } }),
    seq('porch-swing', 'porch', 3.1, 0.3, [ch('rotation.x', 1.4, 0)]),
    seq('planter-0-screw', 'planter-0', 3.5, 0.25,
        [ch('position.y', 0.1, 0.38), ch('rotation.y', 0, 3 * TAU)], { appear: true }),
    seq('planter-1-screw', 'planter-1', 3.6, 0.25,
        [ch('position.y', 0.1, 0.38), ch('rotation.y', 0, -3 * TAU)], { appear: true }),
    seq('slab-reseal', 'slab', 2.1, 0.4, [ch('position.y', -1.8, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('latch', 'cabin', 4.1, 0.12, [ch('position.y', 0.72, 0.68)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('slab-reopen', 'slab', 0.9, 0.4, [ch('position.y', -0.1, -1.8)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('planter-0-unscrew', 'planter-0', 0.05, 0.25,
        [ch('position.y', 0.38, 0.1), ch('rotation.y', 3 * TAU, 0)], { vanish: true }),
    seq('planter-1-unscrew', 'planter-1', 0.15, 0.25,
        [ch('position.y', 0.38, 0.1), ch('rotation.y', -3 * TAU, 0)], { vanish: true }),
    seq('porch-fold', 'porch', 0.2, 0.3, [ch('rotation.x', 0, 1.4)]),
    seq('chimney-sink', 'chimney', 0.6, 0.35, [ch('position.y', 1.35, 0.5)],
        { vanish: true, sound: { id: 'stow', rate: 1.05 } }),
    seq('roof-0-unfold', 'roof-0', 1.0, 0.3, [ch('rotation.x', 0.55, -1.35)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('roof-1-unfold', 'roof-1', 1.12, 0.3, [ch('rotation.x', -0.55, 1.35)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('cabin-sink', 'cabin', 1.5, 0.5, [ch('position.y', 0.68, -1.15)],
        { vanish: true, sound: { id: 'stow', rate: 0.92, at: 0 } }),
    seq('footing-sink', 'footing', 2.1, 0.4, [ch('position.y', 0.14, -0.6)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 2.9, 0.56, [ch('position.y', -1.8, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.5, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.5, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createHouse({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#a89b82', dark: '#6e6452', led: [0x2a1c05, 0xffc25e] });
  const root = new THREE.Group();
  root.name = 'house';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.94, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const footing = new THREE.Mesh(chamferBox(THREE, 2.4, 0.3, 1.8), mat.metal);
  footing.position.y = 0.14;
  root.add(add('footing', 'footing', 0, footing, [0, -0.9, 0]));

  const cabin = new THREE.Group();
  cabin.add(new THREE.Mesh(chamferBox(THREE, 1.9, 0.85, 1.4), mat.dark));
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.68, 0);
  gableShape.lineTo(0.68, 0);
  gableShape.lineTo(0, 0.42);
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.86, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-0.93, 0.425, 0);
  cabin.add(new THREE.Mesh(gableGeo, mat.dark));
  const door = new THREE.Mesh(chamferBox(THREE, 0.45, 0.6, 0.04), mat.hazard);
  door.position.set(0.5, -0.12, 0.71);
  const winFront = new THREE.Mesh(chamferBox(THREE, 0.8, 0.24, 0.03), mat.led);
  winFront.position.set(-0.4, 0.1, 0.715);
  const winBack = new THREE.Mesh(chamferBox(THREE, 1.3, 0.24, 0.03), mat.led);
  winBack.position.set(0, 0.1, -0.715);
  cabin.add(door, winFront, winBack);
  cabin.position.y = 0.68;
  root.add(add('cabin', 'cabin', 0, cabin, [0, 1.1, 0]));

  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.89, 0);
    pivot.rotation.x = i ? -0.55 : 0.55;
    const panel = new THREE.Mesh(chamferBox(THREE, 2.0, 0.05, 0.96), mat.metal);
    panel.position.z = side * 0.48;
    pivot.add(panel);
    cabin.add(pivot);
    add(`roof-${i}`, 'roof', i, pivot, [0, 0.7, side * 0.9]);
  }

  const chimney = new THREE.Group();
  chimney.add(new THREE.Mesh(chamferBox(THREE, 0.28, 0.9, 0.28), mat.metal));
  const cap = new THREE.Mesh(chamferBox(THREE, 0.36, 0.07, 0.36), mat.dark);
  cap.position.y = 0.48;
  chimney.add(cap);
  chimney.position.set(-0.6, 1.35, -0.35);
  root.add(add('chimney', 'chimney', 0, chimney, [0, 1.4, 0]));

  const porch = new THREE.Group();
  porch.position.set(0.5, 0.28, 0.71);
  const awning = new THREE.Mesh(chamferBox(THREE, 0.7, 0.04, 0.5), mat.hazard);
  awning.position.z = 0.26;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat.beacon);
  lamp.position.set(0, -0.07, 0.42);
  porch.add(awning, lamp);
  cabin.add(porch);
  add('porch', 'porch', 0, porch, [0.6, 0.3, 0.8]);

  for (let i = 0; i < 2; i++) {
    const planter = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 8), mat.dark);
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat.metal);
    shrub.position.y = 0.14;
    planter.add(pot, shrub);
    planter.position.set(i ? 1.0 : -1.0, 0.38, 0.75);
    root.add(add(`planter-${i}`, 'planter', i, planter, [i ? 0.7 : -0.7, 0.3, 0.8]));
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['cabin', 'footing', 'chimney'],
  });

  const rig = createRig({
    name: 'house',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.1 + Math.sin(clock * 2.2) * 0.25;
      mat.beacon.emissiveIntensity = dead ? 0 : 1.5 + Math.sin(clock * 1.8) * 0.4;
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createHouse;
