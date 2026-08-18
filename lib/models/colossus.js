import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

const LOW = { pelvis: 0.42, torso: 1.12, head: 1.44 };
const UP = { pelvis: 2.08, torso: 2.78, head: 3.1 };
const LEG_DOCK = -0.73;
const LEG_UP = 0.93;
const DROP = 2.6;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.7, [ch('position.y', -0.1, -2.1)],
        { sound: { id: 'heavy', rate: 0.68, at: 0 } }),
    seq('pelvis-surface', 'pelvis', 1.1, 0.65, [ch('position.y', LOW.pelvis - DROP, LOW.pelvis)],
        { appear: true, sound: { id: 'heavy', rate: 1.0 } }),
    seq('torso-surface', 'torso', 1.13, 0.65, [ch('position.y', LOW.torso - DROP, LOW.torso)],
        { appear: true, sound: { id: 'heavy', rate: 1.1 } }),
    seq('head-surface', 'head', 1.16, 0.65, [ch('position.y', LOW.head - DROP, LOW.head)],
        { appear: true }),
    seq('leg-0-dock', 'leg-0', 1.95, 0.45, [ch('position.y', -2.6, LEG_DOCK)],
        { appear: true, sound: { id: 'piece', rate: 0.88 } }),
    seq('leg-1-dock', 'leg-1', 1.98, 0.45, [ch('position.y', -2.6, LEG_DOCK)],
        { appear: true, sound: { id: 'piece', rate: 0.94 } }),
    seq('leg-0-jack', 'leg-0', 2.55, 0.6, [ch('position.y', LEG_DOCK, LEG_UP)],
        { sound: { id: 'heavy', rate: 0.85 } }),
    seq('leg-1-jack', 'leg-1', 2.55, 0.6, [ch('position.y', LEG_DOCK, LEG_UP)]),
    seq('pelvis-jacked', 'pelvis', 2.55, 0.6, [ch('position.y', LOW.pelvis, UP.pelvis)]),
    seq('torso-jacked', 'torso', 2.55, 0.6, [ch('position.y', LOW.torso, UP.torso)]),
    seq('head-jacked', 'head', 2.55, 0.6, [ch('position.y', LOW.head, UP.head)]),
    seq('slab-reseal', 'slab', 3.25, 0.45, [ch('position.y', -2.1, -0.1)],
        { sound: { id: 'heavy', rate: 0.76 } }),
    seq('pauldron-0-drape', 'pauldron-0', 3.3, 0.35, [ch('rotation.z', 1.2, 0)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('pauldron-1-drape', 'pauldron-1', 3.42, 0.35, [ch('rotation.z', -1.2, 0)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('arm-0-unfold', 'arm-0', 3.55, 0.4, [ch('rotation.x', -1.5, 0)],
        { sound: { id: 'servo', rate: 1.0, at: 0 } }),
    seq('arm-1-unfold', 'arm-1', 3.7, 0.4, [ch('rotation.x', -1.5, 0)],
        { sound: { id: 'servo', rate: 1.06, at: 0 } }),
    seq('cannon-extend', 'cannon', 4.0, 0.35, [ch('position.z', -0.02, 0.3)],
        { sound: { id: 'piece', rate: 1.15 } }),
    seq('head-rise', 'head', 4.1, 0.3, [ch('position.y', UP.head, 3.52)],
        { sound: { id: 'piece', rate: 1.2 } }),
    seq('antenna-0-screw', 'antenna-0', 4.45, 0.25,
        [ch('position.y', 0.1, 0.26), ch('rotation.y', 0, 3 * TAU)]),
    seq('antenna-1-screw', 'antenna-1', 4.55, 0.25,
        [ch('position.y', 0.1, 0.26), ch('rotation.y', 0, -3 * TAU)]),
    seq('latch', 'head', 4.85, 0.12, [ch('position.y', 3.52, 3.48)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('antenna-0-unscrew', 'antenna-0', 0.05, 0.25,
        [ch('position.y', 0.26, 0.1), ch('rotation.y', 3 * TAU, 0)]),
    seq('antenna-1-unscrew', 'antenna-1', 0.15, 0.25,
        [ch('position.y', 0.26, 0.1), ch('rotation.y', -3 * TAU, 0)]),
    seq('head-seat', 'head', 0.35, 0.3, [ch('position.y', 3.48, UP.head)],
        { sound: { id: 'stow', rate: 1.15 } }),
    seq('cannon-retract', 'cannon', 0.4, 0.3, [ch('position.z', 0.3, -0.02)]),
    seq('arm-0-fold', 'arm-0', 0.75, 0.4, [ch('rotation.x', 0, -1.5)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('arm-1-fold', 'arm-1', 0.9, 0.4, [ch('rotation.x', 0, -1.5)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('pauldron-0-fold', 'pauldron-0', 1.05, 0.35, [ch('rotation.z', 0, 1.2)]),
    seq('pauldron-1-fold', 'pauldron-1', 1.17, 0.35, [ch('rotation.z', 0, -1.2)]),
    seq('slab-reopen', 'slab', 1.3, 0.45, [ch('position.y', -0.1, -2.1)],
        { sound: { id: 'heavy', rate: 0.68, at: 0 } }),
    seq('leg-0-unjack', 'leg-0', 1.85, 0.6, [ch('position.y', LEG_UP, LEG_DOCK)],
        { sound: { id: 'stow', rate: 0.95, at: 0 } }),
    seq('leg-1-unjack', 'leg-1', 1.85, 0.6, [ch('position.y', LEG_UP, LEG_DOCK)]),
    seq('pelvis-lowered', 'pelvis', 1.85, 0.6, [ch('position.y', UP.pelvis, LOW.pelvis)]),
    seq('torso-lowered', 'torso', 1.85, 0.6, [ch('position.y', UP.torso, LOW.torso)]),
    seq('head-lowered', 'head', 1.85, 0.6, [ch('position.y', UP.head, LOW.head)]),
    seq('leg-0-submerge', 'leg-0', 2.5, 0.5, [ch('position.y', LEG_DOCK, -2.6)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('leg-1-submerge', 'leg-1', 2.53, 0.5, [ch('position.y', LEG_DOCK, -2.6)],
        { vanish: true }),
    seq('head-submerge', 'head', 3.05, 0.6, [ch('position.y', LOW.head, LOW.head - DROP)],
        { vanish: true }),
    seq('torso-submerge', 'torso', 3.08, 0.6, [ch('position.y', LOW.torso, LOW.torso - DROP)],
        { vanish: true, sound: { id: 'stow', rate: 1.0, at: 0 } }),
    seq('pelvis-submerge', 'pelvis', 3.11, 0.6,
        [ch('position.y', LOW.pelvis, LOW.pelvis - DROP)], { vanish: true }),
    seq('slab-seal', 'slab', 3.75, 0.6, [ch('position.y', -2.1, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 4.4, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 4.4, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createColossus({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#9aa3b2', dark: '#555e6d', led: [0x08202e, 0x37c6ff] });
  const root = new THREE.Group();
  root.name = 'colossus';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.07, 8, 52).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.14, 0.26, 44), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2.2, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const leg = new THREE.Group();
    const thigh = new THREE.Mesh(chamferBox(THREE, 0.46, 0.85, 0.55), mat.metal);
    thigh.position.y = 0.55;
    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.5, 12)
      .rotateZ(Math.PI / 2), mat.dark);
    knee.position.y = 0.08;
    const shin = new THREE.Mesh(chamferBox(THREE, 0.38, 0.8, 0.44), mat.dark);
    shin.position.y = -0.35;
    const foot = new THREE.Mesh(chamferBox(THREE, 0.5, 0.16, 0.85), mat.metal);
    foot.position.set(0, -0.82, 0.12);
    const toe = new THREE.Mesh(chamferBox(THREE, 0.54, 0.12, 0.2), mat.hazard);
    toe.position.set(0, -0.79, 0.58);
    leg.add(thigh, knee, shin, foot, toe);
    leg.position.set(sx * 0.52, LEG_UP, 0);
    root.add(add(`leg-${i}`, 'leg', i, leg, [sx * 0.9, 0.3, 0]));
  }

  const pelvis = new THREE.Group();
  pelvis.add(new THREE.Mesh(chamferBox(THREE, 1.1, 0.42, 0.62), mat.dark));
  const belt = new THREE.Mesh(chamferBox(THREE, 1.12, 0.12, 0.64), mat.hazard);
  belt.position.y = 0.1;
  const groin = new THREE.Mesh(chamferBox(THREE, 0.4, 0.3, 0.2), mat.metal);
  groin.position.set(0, -0.22, 0.18);
  pelvis.add(belt, groin);
  pelvis.position.y = UP.pelvis;
  root.add(add('pelvis', 'pelvis', 0, pelvis, [0, 0.8, 0]));

  const torso = new THREE.Group();
  torso.add(new THREE.Mesh(chamferBox(THREE, 1.5, 1.0, 0.8), mat.metal));
  const reactor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16)
    .rotateX(Math.PI / 2), mat.led);
  reactor.position.set(0, 0.08, 0.42);
  const grill = new THREE.Mesh(chamferBox(THREE, 0.8, 0.14, 0.05), mat.dark);
  grill.position.set(0, -0.3, 0.415);
  const spine = new THREE.Mesh(chamferBox(THREE, 0.7, 0.6, 0.16), mat.dark);
  spine.position.set(0, 0, -0.44);
  const housing = new THREE.Mesh(chamferBox(THREE, 0.26, 0.26, 0.5), mat.dark);
  housing.position.set(-0.45, 0.62, -0.15);
  torso.add(reactor, grill, spine, housing);
  for (const sx of [-1, 1]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 10)
      .rotateX(Math.PI / 2), mat.metal);
    nozzle.position.set(sx * 0.4, 0.1, -0.55);
    torso.add(nozzle);
  }
  torso.position.y = UP.torso;
  root.add(add('torso', 'torso', 0, torso, [0, 1.6, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const hinge = new THREE.Group();
    hinge.position.set(sx * 0.72, 0.42, 0);
    hinge.rotation.z = 0;
    const armor = new THREE.Mesh(chamferBox(THREE, 0.55, 0.28, 0.7), mat.metal);
    armor.position.x = sx * 0.3;
    const edge = new THREE.Mesh(chamferBox(THREE, 0.57, 0.08, 0.72), mat.hazard);
    edge.position.set(sx * 0.3, -0.14, 0);
    hinge.add(armor, edge);
    torso.add(hinge);
    add(`pauldron-${i}`, 'pauldron', i, hinge, [sx * 0.9, 0.5, 0]);
  }

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.86, 0.28, 0);
    const upper = new THREE.Mesh(chamferBox(THREE, 0.3, 0.62, 0.34), mat.dark);
    upper.position.y = -0.3;
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10)
      .rotateZ(Math.PI / 2), mat.metal);
    elbow.position.y = -0.64;
    const fore = new THREE.Mesh(chamferBox(THREE, 0.26, 0.55, 0.3), mat.metal);
    fore.position.y = -0.95;
    const fist = new THREE.Mesh(chamferBox(THREE, 0.3, 0.24, 0.32), mat.hazard);
    fist.position.y = -1.32;
    arm.add(upper, elbow, fore, fist);
    torso.add(arm);
    add(`arm-${i}`, 'arm', i, arm, [sx * 0.9, 0.2, 0]);
  }

  const cannon = new THREE.Group();
  const barrel = new THREE.Mesh(chamferBox(THREE, 0.18, 0.18, 0.7), mat.metal);
  const muzzle = new THREE.Mesh(chamferBox(THREE, 0.22, 0.22, 0.1), mat.hazard);
  muzzle.position.z = 0.38;
  cannon.add(barrel, muzzle);
  cannon.position.set(-0.45, 0.62, 0.3);
  torso.add(cannon);
  add('cannon', 'cannon', 0, cannon, [-0.6, 0.6, 0.9]);

  const head = new THREE.Group();
  head.add(new THREE.Mesh(chamferBox(THREE, 0.5, 0.42, 0.5), mat.metal));
  const visor = new THREE.Mesh(chamferBox(THREE, 0.36, 0.12, 0.04), mat.led);
  visor.position.set(0, 0.04, 0.26);
  const crest = new THREE.Mesh(chamferBox(THREE, 0.1, 0.16, 0.4), mat.dark);
  crest.position.y = 0.28;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 12), mat.dark);
  neck.position.y = -0.3;
  head.add(visor, crest, neck);
  head.position.y = 3.48;
  root.add(add('head', 'head', 0, head, [0, 1.2, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const antenna = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 6), mat.dark);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat.beacon);
    tip.position.y = 0.17;
    antenna.add(rod, tip);
    antenna.position.set(sx * 0.18, 0.26, -0.15);
    head.add(antenna);
    add(`antenna-${i}`, 'antenna', i, antenna, [sx * 0.35, 0.6, -0.3]);
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['torso', 'pelvis', 'leg-0', 'leg-1', 'head'],
  });

  const rig = createRig({
    name: 'colossus',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.4 + Math.sin(clock * 2.6) * 0.6;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 5.4) > 0.4 ? 2.4 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createColossus;
