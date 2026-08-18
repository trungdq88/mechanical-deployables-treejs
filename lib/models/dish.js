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
    seq('base-rise', 'base', 1.0, 0.45, [ch('position.y', -0.7, 0.21)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    seq('anchor-0-screw', 'anchor-0', 1.55, 0.3,
        [ch('position.y', 0.2, 0.5), ch('rotation.y', 0, 3 * TAU)], { appear: true }),
    seq('anchor-1-screw', 'anchor-1', 1.65, 0.3,
        [ch('position.y', 0.2, 0.5), ch('rotation.y', 0, -3 * TAU)], { appear: true }),
    seq('mast-rise', 'mast', 1.6, 0.4, [ch('position.y', -0.15, 0.95)],
        { appear: true, sound: { id: 'heavy', rate: 1.05 } }),
    seq('collar-screw', 'collar', 2.1, 0.4,
        [ch('position.y', 0.3, 1.35), ch('rotation.y', 0, -2 * TAU)], { appear: true }),
    seq('slab-reseal', 'slab', 2.15, 0.4, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('cradle-rise', 'cradle', 2.6, 0.35, [ch('position.y', 1.2, 1.55)],
        { appear: true, sound: { id: 'piece', rate: 0.95 } }),
    seq('cradle-tilt', 'cradle', 3.0, 0.25, [ch('rotation.x', 0, 0.5)]),
    seq('dish-unfold', 'dish', 3.3, 0.5,
        [ch('scale.x', 0.18, 1), ch('scale.z', 0.18, 1)],
        { appear: true, sound: { id: 'servo', rate: 0.8, at: 0 } }),
    seq('counter-slide', 'counter', 3.5, 0.3, [ch('position.z', -0.15, -0.45)]),
    seq('feed-rise', 'feed', 3.85, 0.3, [ch('position.y', -0.1, 0.55)],
        { sound: { id: 'piece', rate: 1.15 } }),
    seq('latch', 'cradle', 4.3, 0.12, [ch('position.y', 1.55, 1.51)],
        { sound: { id: 'lock', at: 1 } }),
  ];

  const retract = [
    seq('feed-sink', 'feed', 0.05, 0.3, [ch('position.y', 0.55, -0.1)],
        { sound: { id: 'stow', rate: 1.15 } }),
    seq('counter-return', 'counter', 0.2, 0.3, [ch('position.z', -0.45, -0.15)]),
    seq('dish-fold', 'dish', 0.5, 0.45,
        [ch('scale.x', 1, 0.18), ch('scale.z', 1, 0.18)],
        { vanish: true, sound: { id: 'servo', rate: 0.72, at: 0 } }),
    seq('cradle-untilt', 'cradle', 1.0, 0.25, [ch('rotation.x', 0.5, 0)]),
    seq('cradle-sink', 'cradle', 1.3, 0.3, [ch('position.y', 1.51, 1.2)],
        { vanish: true, sound: { id: 'stow', rate: 1.05 } }),
    seq('slab-reopen', 'slab', 1.55, 0.4, [ch('position.y', -0.1, -1.6)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('collar-unscrew', 'collar', 1.7, 0.4,
        [ch('position.y', 1.35, 0.3), ch('rotation.y', -2 * TAU, 0)], { vanish: true }),
    seq('mast-sink', 'mast', 2.2, 0.4, [ch('position.y', 0.95, -0.15)],
        { vanish: true, sound: { id: 'stow', rate: 0.95, at: 0 } }),
    seq('anchor-0-unscrew', 'anchor-0', 2.3, 0.3,
        [ch('position.y', 0.5, 0.2), ch('rotation.y', 3 * TAU, 0)], { vanish: true }),
    seq('anchor-1-unscrew', 'anchor-1', 2.4, 0.3,
        [ch('position.y', 0.5, 0.2), ch('rotation.y', -3 * TAU, 0)], { vanish: true }),
    seq('base-sink', 'base', 2.75, 0.4, [ch('position.y', 0.21, -0.7)],
        { vanish: true, sound: { id: 'stow', rate: 0.85, at: 0 } }),
    seq('slab-seal', 'slab', 3.25, 0.56, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.86, 0.24, [ch('position.y', -0.1, -0.2)], { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.86, 0.24, [ch('position.y', 0, -0.15)], { vanish: true }),
  ];

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
  };
}

export function createDish({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#8f96a3', dark: '#5a616c', led: [0x1a1030, 0xb28aff] });
  const root = new THREE.Group();
  root.name = 'dish';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.84, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  const base = new THREE.Group();
  base.add(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 0.45, 26), mat.metal));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.1, 26, 1, true), mat.hazard);
  band.position.y = 0.1;
  base.add(band);
  base.position.y = 0.21;
  root.add(add('base', 'base', 0, base, [0, -0.9, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const anchor = new THREE.Group();
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), mat.dark);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 6), mat.metal);
    head.position.y = 0.14;
    anchor.add(bolt, head);
    anchor.position.set(sx * 1.05, 0.5, 0);
    root.add(add(`anchor-${i}`, 'anchor', i, anchor, [sx * 1.4, 0.4, 0]));
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 16), mat.dark);
  mast.position.y = 0.95;
  root.add(add('mast', 'mast', 0, mast, [0, 1.1, 0]));

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 18),
                                [mat.hazard, mat.dark, mat.dark]);
  collar.position.y = 1.35;
  root.add(add('collar', 'collar', 0, collar, [1.2, 0.4, 0]));

  const cradle = new THREE.Group();
  cradle.add(new THREE.Mesh(chamferBox(THREE, 0.5, 0.3, 0.5), mat.dark));
  cradle.position.y = 1.51;
  cradle.rotation.x = 0.5;
  root.add(add('cradle', 'cradle', 0, cradle, [0, 1.3, 0]));

  const dish = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.15, 0.07, 28), mat.metal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 8, 32).rotateX(Math.PI / 2), mat.led);
  ring.position.y = 0.05;
  dish.add(plate, ring);
  dish.position.y = 0.18;
  cradle.add(dish);
  add('dish', 'dish', 0, dish, [0, 0.9, 0.5]);

  const feed = new THREE.Group();
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), mat.dark);
  strut.position.y = 0.075;
  const horn = new THREE.Mesh(chamferBox(THREE, 0.16, 0.16, 0.16), mat.metal);
  horn.position.y = 0.66;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat.beacon);
  tip.position.y = 0.78;
  feed.add(strut, horn, tip);
  feed.position.y = 0.55;
  cradle.add(feed);
  add('feed', 'feed', 0, feed, [0, 0.8, -0.4]);

  const counter = new THREE.Mesh(chamferBox(THREE, 0.35, 0.35, 0.35), mat.hazard);
  counter.position.set(0, 0, -0.45);
  cradle.add(counter);
  add('counter', 'counter', 0, counter, [0, 0.3, -1.0]);

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['base', 'mast', 'cradle'],
  });

  const rig = createRig({
    name: 'dish',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.0 + Math.sin(clock * 2.8) * 0.4;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 4.4) > 0.5 ? 2.2 : 0.2);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createDish;
