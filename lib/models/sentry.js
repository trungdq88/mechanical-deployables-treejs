import { createRig, seq, ch } from '../contract.js';
import { makeMaterials, ringSeg, chamferBox } from '../stock.js';
import { wreckClip } from '../wreck.js';

const TAU = Math.PI * 2;

function buildClips() {
  const deploy = [
    seq('slab-open', 'slab', 0, 0.6, [ch('position.y', -0.1, -1.6)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
  ];
  const retract = [];

  for (let i = 0; i < 4; i++) {
    deploy.push(
      seq(`base-${i}-rise`, `base-${i}`, 0.72 + i * 0.05, 0.28,
          [ch('position.y', -0.5, 0.04)],
          { appear: true, sound: { id: 'heavy', rate: 1 + i * 0.03 } }),
      seq(`base-${i}-spread`, `base-${i}`, 0.95 + i * 0.05, 0.26,
          [ch('scale.x', 0.84, 1), ch('scale.z', 0.84, 1)]),
    );
    retract.push(
      seq(`base-${i}-narrow`, `base-${i}`, 1.75 + i * 0.04, 0.22,
          [ch('scale.x', 1, 0.84), ch('scale.z', 1, 0.84)]),
      seq(`base-${i}-sink`, `base-${i}`, 2.1 + i * 0.05, 0.26,
          [ch('position.y', 0.04, -0.5)],
          { vanish: true, sound: { id: 'stow', rate: 0.88 + i * 0.04 } }),
    );
  }

  for (let i = 0; i < 2; i++) {
    deploy.push(seq(`anchor-${i}-screw`, `anchor-${i}`, 1.35 + i * 0.1, 0.4,
                    [ch('position.y', 0.06, 0.3), ch('rotation.y', 0, 3 * TAU)],
                    { appear: true }));
    retract.push(seq(`anchor-${i}-unscrew`, `anchor-${i}`, 1.45 + i * 0.08, 0.32,
                     [ch('position.y', 0.3, 0.06), ch('rotation.y', 3 * TAU, 0)],
                     { vanish: true }));
  }

  deploy.push(
    seq('pedestal-rise', 'pedestal', 1.3, 0.36, [ch('position.y', -0.45, 0.55)],
        { appear: true, sound: { id: 'heavy', rate: 0.95 } }),
    seq('collar-screw', 'collar', 1.7, 0.44,
        [ch('position.y', 0.45, 0.87), ch('rotation.y', 0, -2 * TAU)], { appear: true }),
    seq('turret-rise', 'turret', 1.95, 0.4, [ch('position.y', 0.35, 1.21)],
        { appear: true, sound: { id: 'piece', rate: 1 } }),
    seq('slab-reseal', 'slab', 2.0, 0.4, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.78 } }),
    seq('radar-unfold', 'radar', 3.1, 0.4, [ch('rotation.x', -1.4, 0.15)],
        { sound: { id: 'servo', rate: 0.9, at: 0 } }),
    seq('latch', 'turret', 3.85, 0.12, [ch('position.y', 1.21, 1.18)],
        { sound: { id: 'lock', at: 1 } }),
  );
  retract.push(
    seq('slab-reopen', 'slab', 0.6, 0.4, [ch('position.y', -0.1, -1.6)],
        { sound: { id: 'heavy', rate: 0.72, at: 0 } }),
    seq('radar-fold', 'radar', 0, 0.34, [ch('rotation.x', 0.15, -1.4)],
        { sound: { id: 'servo', rate: 0.8, at: 0 } }),
    seq('turret-sink', 'turret', 0.75, 0.36, [ch('position.y', 1.18, 0.35)],
        { vanish: true, sound: { id: 'stow', rate: 1.05 } }),
    seq('collar-unscrew', 'collar', 0.9, 0.4,
        [ch('position.y', 0.87, 0.45), ch('rotation.y', -2 * TAU, 0)], { vanish: true }),
    seq('pedestal-sink', 'pedestal', 1.35, 0.34, [ch('position.y', 0.55, -0.45)],
        { vanish: true, sound: { id: 'stow', rate: 0.95 } }),
    seq('slab-seal', 'slab', 2.55, 0.56, [ch('position.y', -1.6, -0.1)],
        { sound: { id: 'heavy', rate: 0.72 } }),
    seq('seam-sink-slab', 'slab', 3.16, 0.24, [ch('position.y', -0.1, -0.2)],
        { vanish: true }),
    seq('seam-sink-shaft', 'shaft', 3.16, 0.24, [ch('position.y', 0, -0.15)],
        { vanish: true }),
  );

  for (const s of deploy) s.at += 0.28;
  deploy.unshift(
    seq('seam-rise-slab', 'slab', 0, 0.22, [ch('position.y', -0.2, -0.1)], { appear: true }),
    seq('seam-rise-shaft', 'shaft', 0, 0.22, [ch('position.y', -0.15, 0)], { appear: true }),
  );

  const alert = [
    seq('sweep', 'turret', 0.1, 1.7, [ch('rotation.y', 0, TAU)],
        { sound: { id: 'servo', rate: 0.65, at: 0 } }),
  ];
  for (let i = 0; i < 2; i++) {
    deploy.push(seq(`barrel-${i}-extend`, `barrel-${i}`, 2.6 + i * 0.14, 0.34,
                    [ch('position.z', 0.12, 0.62)],
                    { sound: { id: 'servo', rate: 1.05 + i * 0.1, at: 0 } }));
    retract.push(seq(`barrel-${i}-retract`, `barrel-${i}`, 0.25 + i * 0.1, 0.3,
                     [ch('position.z', 0.62, 0.12)],
                     { sound: { id: 'servo', rate: 0.9 + i * 0.05, at: 0 } }));
    alert.push(
      seq(`barrel-${i}-recoil`, `barrel-${i}`, 0.35 + i * 0.5, 0.14,
          [ch('position.z', 0.62, 0.42)], { sound: { id: 'small', rate: 1.1, at: 0 } }),
      seq(`barrel-${i}-return`, `barrel-${i}`, 0.52 + i * 0.5, 0.22,
          [ch('position.z', 0.42, 0.62)]),
    );
  }

  return {
    deploy: { name: 'deploy', sequences: deploy },
    retract: { name: 'retract', sequences: retract },
    alert: { name: 'alert', sequences: alert },
  };
}

export function createSentry({ THREE, playSound = null, speed = 1.5 } = {}) {
  const mat = makeMaterials(THREE, { metal: '#8d9591', dark: '#616864', led: [0x3a0f0f, 0xff5522] });
  const root = new THREE.Group();
  root.name = 'sentry';
  const parts = [];

  const add = (name, group, index, object, explode) => {
    object.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    parts.push({ name, group, index, object, explode });
    return object;
  };

  const shaft = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 8, 48).rotateX(Math.PI / 2), mat.dark);
  rim.position.y = 0.05;
  shaft.add(rim);
  root.add(add('shaft', 'terrain', 0, shaft, [0, -0.6, 0]));

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.06, 2.0, 0.26, 40), mat.soil);
  slab.position.y = -0.1;
  root.add(add('slab', 'terrain', 1, slab, [0, -2, 0]));

  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * TAU + 0.05, a1 = ((i + 1) / 4) * TAU - 0.05;
    const m = new THREE.Mesh(ringSeg(THREE, 1.1, 1.85, a0, a1, 0.34), i % 2 ? mat.dark : mat.metal);
    m.position.y = 0.04;
    const mid = (a0 + a1) / 2;
    root.add(add(`base-${i}`, 'base', i, m, [Math.cos(mid) * 1.4, 0.15, -Math.sin(mid) * 1.4]));
  }

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const anchor = new THREE.Group();
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10), mat.dark);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 6), mat.metal);
    head.position.y = 0.16;
    anchor.add(bolt, head);
    anchor.position.set(sx * 1.48, 0.3, 0);
    root.add(add(`anchor-${i}`, 'anchor', i, anchor, [sx * 1.6, 0.5, 0]));
  }

  const pedestal = new THREE.Group();
  pedestal.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.7, 22), mat.metal));
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.04, 8, 36).rotateX(Math.PI / 2), mat.led);
  ledRing.position.y = 0.25;
  pedestal.add(ledRing);
  pedestal.position.y = 0.55;
  root.add(add('pedestal', 'pedestal', 0, pedestal, [0, 0.7, 0]));

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.16, 22),
                                [mat.hazard, mat.dark, mat.dark]);
  collar.position.y = 0.87;
  root.add(add('collar', 'collar', 0, collar, [1.4, 0.3, 0]));

  const turret = new THREE.Group();
  turret.add(new THREE.Mesh(chamferBox(THREE, 1.3, 0.55, 1.1), mat.dark));
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(chamferBox(THREE, 0.16, 0.42, 0.82), mat.metal);
    cheek.position.set(sx * 0.71, -0.02, -0.06);
    turret.add(cheek);
  }
  const visor = new THREE.Mesh(chamferBox(THREE, 0.7, 0.12, 0.05), mat.led);
  visor.position.set(0, 0.08, 0.56);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), mat.dark);
  post.position.set(0, 0.32, -0.4);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat.beacon);
  bulb.position.set(0, 0.42, -0.4);
  turret.add(visor, post, bulb);
  turret.position.y = 1.18;
  root.add(add('turret', 'turret', 0, turret, [0, 1.5, 0]));

  for (let i = 0; i < 2; i++) {
    const sx = i ? -1 : 1;
    const barrel = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.92, 14)
      .rotateX(Math.PI / 2), mat.metal);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.34, 14)
      .rotateX(Math.PI / 2), mat.dark);
    sleeve.position.z = -0.18;
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.042, 8, 16), mat.dark);
    muzzle.position.z = 0.43;
    barrel.add(tube, sleeve, muzzle);
    barrel.position.set(sx * 0.3, -0.02, 0.62);
    turret.add(barrel);
    add(`barrel-${i}`, 'barrel', i, barrel, [sx * 0.5, 0.15, 1.1]);
  }

  const radar = new THREE.Group();
  radar.position.set(0, 0.275, -0.5);
  radar.rotation.x = 0.15;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 10), mat.dark);
  arm.position.y = 0.15;
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.08, 0.1, 20), mat.metal);
  dish.position.y = 0.34;
  dish.rotation.x = -0.5;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat.beacon);
  dot.position.set(0, 0.4, 0.06);
  radar.add(arm, dish, dot);
  turret.add(radar);
  add('radar', 'radar', 0, radar, [0, 0.9, -0.8]);

  const clips = buildClips();
  clips.destroyed = wreckClip(THREE, {
    root, parts,
    impacts: ['turret', 'pedestal', 'base-0', 'base-2'],
  });

  const rig = createRig({
    name: 'sentry',
    root,
    parts,
    clips,
    playSound,
    fx({ clock, clip }) {
      const dead = clip === 'destroyed';
      mat.led.emissiveIntensity = dead ? 0 : 1.1 + Math.sin(clock * 4) * 0.5;
      mat.beacon.emissiveIntensity = dead ? 0 : (Math.sin(clock * 6) > 0.4 ? 2.4 : 0.15);
    },
  });
  rig.setSpeed(speed);
  return rig;
}

export default createSentry;
