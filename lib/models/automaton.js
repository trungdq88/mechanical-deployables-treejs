import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

const LOW = { pelvis: 0.27, torso: 0.91, head: 1.34 };
const UP = { pelvis: 1.48, torso: 2.12, head: 2.55 };
const LEG_DOCK = -0.54;
const LEG_UP = 0.67;
const DROP = 2.0;

function buildClips() {
  const deploy = [
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
    seq('slab-open', 'slab', 0.28, 0.62, [ch('position.y', -0.1, -1.7)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('pelvis-surface', 'pelvis', 1.0, 0.6, [ch('position.y', LOW.pelvis - DROP, LOW.pelvis)],
        { appear: true, sound: { id: 'heavy', rate: 1.0 } }),
    seq('torso-surface', 'torso', 1.03, 0.6, [ch('position.y', LOW.torso - DROP, LOW.torso)],
        { appear: true, sound: { id: 'heavy', rate: 1.1 } }),
    seq('head-surface', 'head', 1.06, 0.6, [ch('position.y', LOW.head - DROP, LOW.head)],
        { appear: true }),
    seq('leg-0-dock', 'leg-0', 1.75, 0.4, [ch('position.y', -2.3, LEG_DOCK)],
        { appear: true, sound: { id: 'piece', rate: 0.9 } }),
    seq('leg-1-dock', 'leg-1', 1.78, 0.4, [ch('position.y', -2.3, LEG_DOCK)],
        { appear: true, sound: { id: 'piece', rate: 0.96 } }),
    seq('leg-0-jack', 'leg-0', 2.3, 0.55, [ch('position.y', LEG_DOCK, LEG_UP)],
        { sound: { id: 'heavy', rate: 0.9 } }),
    seq('leg-1-jack', 'leg-1', 2.3, 0.55, [ch('position.y', LEG_DOCK, LEG_UP)]),
    seq('pelvis-jacked', 'pelvis', 2.3, 0.55, [ch('position.y', LOW.pelvis, UP.pelvis)]),
    seq('torso-jacked', 'torso', 2.3, 0.55, [ch('position.y', LOW.torso, UP.torso)]),
    seq('head-jacked', 'head', 2.3, 0.55, [ch('position.y', LOW.head, UP.head)]),
    seq('slab-reseal', 'slab', 2.95, 0.4, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('arm-0-unfold', 'arm-0', 3.0, 0.35, [ch('rotation.x', -1.5, 0)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('arm-1-unfold', 'arm-1', 3.15, 0.35, [ch('rotation.x', -1.5, 0)],
        { sound: { id: 'servo', rate: 0.97, at: 0 } }),
    seq('head-rise', 'head', 3.5, 0.3, [ch('position.y', UP.head, 2.82)],
        { sound: { id: 'piece', rate: 1.1 } }),
    seq('antenna-0-screw', 'antenna-0', 3.9, 0.25,
        [ch('position.y', 0.28, 0.46), ch('rotation.y', 0, 3 * TAU)]),
    seq('antenna-1-screw', 'antenna-1', 4.0, 0.25,
        [ch('position.y', 0.28, 0.46), ch('rotation.y', 0, -3 * TAU)]),
    seq('latch', 'head', 4.35, 0.12, [ch('position.y', 2.82, 2.78)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('antenna-0-unscrew', 'antenna-0', 0.05, 0.25,
        [ch('position.y', 0.46, 0.28), ch('rotation.y', 3 * TAU, 0)]),
    seq('antenna-1-unscrew', 'antenna-1', 0.12, 0.25,
        [ch('position.y', 0.46, 0.28), ch('rotation.y', -3 * TAU, 0)]),
    seq('head-seat', 'head', 0.3, 0.3, [ch('position.y', 2.78, UP.head)],
        { sound: { id: 'stow', rate: 1.15 } }),
    seq('arm-0-fold', 'arm-0', 0.45, 0.35, [ch('rotation.x', 0, -1.5)],
        { sound: { id: 'servo', rate: 0.85, at: 0 } }),
    seq('arm-1-fold', 'arm-1', 0.57, 0.35, [ch('rotation.x', 0, -1.5)],
        { sound: { id: 'servo', rate: 0.92, at: 0 } }),
    seq('slab-reopen', 'slab', 0.75, 0.4, [ch('position.y', -0.1, -1.7)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('leg-0-unjack', 'leg-0', 1.2, 0.5, [ch('position.y', LEG_UP, LEG_DOCK)],
        { sound: { id: 'stow', rate: 0.95, at: 0 } }),
    seq('leg-1-unjack', 'leg-1', 1.2, 0.5, [ch('position.y', LEG_UP, LEG_DOCK)]),
    seq('pelvis-lowered', 'pelvis', 1.2, 0.5, [ch('position.y', UP.pelvis, LOW.pelvis)]),
    seq('torso-lowered', 'torso', 1.2, 0.5, [ch('position.y', UP.torso, LOW.torso)]),
    seq('head-lowered', 'head', 1.2, 0.5, [ch('position.y', UP.head, LOW.head)]),
    seq('leg-0-submerge', 'leg-0', 1.78, 0.45, [ch('position.y', LEG_DOCK, -2.3)],
        { vanish: true, sound: { id: 'stow', rate: 0.88, at: 0 } }),
    seq('leg-1-submerge', 'leg-1', 1.81, 0.45, [ch('position.y', LEG_DOCK, -2.3)],
        { vanish: true }),
    seq('head-submerge', 'head', 2.32, 0.55, [ch('position.y', LOW.head, LOW.head - DROP)],
        { vanish: true }),
    seq('torso-submerge', 'torso', 2.35, 0.55, [ch('position.y', LOW.torso, LOW.torso - DROP)],
        { vanish: true, sound: { id: 'stow', rate: 1.0, at: 0 } }),
    seq('pelvis-submerge', 'pelvis', 2.38, 0.55,
        [ch('position.y', LOW.pelvis, LOW.pelvis - DROP)], { vanish: true }),
    seq('slab-seal', 'slab', 3.0, 0.56, [ch('position.y', -1.7, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.61, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.61, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createAutomaton({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#9ba1a8', dark: '#5e646b', led: [0x28100a, 0xff5533] });
  const root = new THREE.Group();
  root.name = 'automaton';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.84, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.74, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const leg = new THREE.Group();
    const thigh = new THREE.Mesh(chamferBox(THREE, 0.3, 0.62, 0.36), mat.metal);
    thigh.position.y = 0.33;
    const shin = new THREE.Mesh(chamferBox(THREE, 0.24, 0.62, 0.3), mat.dark);
    shin.position.y = -0.29;
    const foot = new THREE.Mesh(chamferBox(THREE, 0.3, 0.12, 0.52), mat.metal);
    foot.position.set(0, -0.58, 0.08);
    leg.add(thigh, shin, foot);
    leg.position.set(sx * 0.28, 0.67, 0);
    root.add(add(`leg-${i}`, 'leg', i, leg, [sx * 0.8, 0.3, 0]));
  }

  const pelvis = new THREE.Group();
  pelvis.add(new THREE.Mesh(chamferBox(THREE, 0.85, 0.35, 0.5), mat.dark));
  const belt = new THREE.Mesh(chamferBox(THREE, 0.87, 0.1, 0.52), mat.hazard);
  belt.position.y = 0.08;
  pelvis.add(belt);
  pelvis.position.y = 1.48;
  root.add(add('pelvis', 'pelvis', 0, pelvis, [0, 0.9, 0]));

  const torso = new THREE.Group();
  torso.add(new THREE.Mesh(chamferBox(THREE, 0.95, 0.9, 0.55), mat.metal));
  const chest = new THREE.Mesh(chamferBox(THREE, 0.55, 0.2, 0.03), mat.led);
  chest.position.set(0, 0.12, 0.29);
  const pack = new THREE.Mesh(chamferBox(THREE, 0.6, 0.55, 0.2), mat.dark);
  pack.position.set(0, 0.05, -0.37);
  torso.add(chest, pack);
  torso.position.y = 2.12;
  root.add(add('torso', 'torso', 0, torso, [0, 1.5, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.58, 0.35, 0);
    const upper = new THREE.Mesh(chamferBox(THREE, 0.2, 0.5, 0.24), mat.dark);
    upper.position.y = -0.25;
    const fore = new THREE.Mesh(chamferBox(THREE, 0.17, 0.45, 0.2), mat.metal);
    fore.position.y = -0.72;
    const fist = new THREE.Mesh(chamferBox(THREE, 0.2, 0.16, 0.22), mat.hazard);
    fist.position.y = -1.0;
    arm.add(upper, fore, fist);
    torso.add(arm);
    add(`arm-${i}`, 'arm', i, arm, [sx * 0.8, 0.4, 0]);
  }

  const head = new THREE.Group();
  head.add(new THREE.Mesh(chamferBox(THREE, 0.4, 0.35, 0.4), mat.metal));
  const visor = new THREE.Mesh(chamferBox(THREE, 0.3, 0.1, 0.03), mat.led);
  visor.position.set(0, 0.03, 0.215);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), mat.dark);
  neck.position.y = -0.24;
  head.add(visor, neck);
  head.position.y = 2.78;
  root.add(add('head', 'head', 0, head, [0, 1.1, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const antenna = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 6), mat.dark);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat.beacon);
    tip.position.y = 0.17;
    antenna.add(rod, tip);
    antenna.position.set(sx * 0.2, 0.46, -0.34);
    torso.add(antenna);
    add(`antenna-${i}`, 'antenna', i, antenna, [sx * 0.4, 0.6, -0.4]);
  }

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['torso', 'pelvis', 'leg-0', 'leg-1'],
  });

  const rig = createRig({
    name: 'automaton',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.2 + Math.sin(clock * 3.4) * 0.4;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 5.2) > 0.4 ? 2.2 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createAutomaton;
