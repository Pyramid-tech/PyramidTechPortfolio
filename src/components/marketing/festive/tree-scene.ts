import {
  AdditiveBlending,
  AmbientLight,
  BufferGeometry,
  Color,
  ColorManagement,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LinearSRGBColorSpace,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  NormalBlending,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';

import { radialTexture, smooth } from '@/lib/three-helpers';

const GROUND_Y = -1.22;
const STAR_Y = 1.06;
const LINES_END = 2;
const FILL_START = 1.2;
const FILL_END = 3;
const STILL_FRAME = 8;
const BEAD_SIZE = 0.0125;
const SNOW_LIFT = 0.007;
const BULB_LIFT = 0.025;

const TIERS = [
  { y: -0.84, half: 0.74, height: 0.68 },
  { y: -0.48, half: 0.61, height: 0.62 },
  { y: -0.14, half: 0.485, height: 0.56 },
  { y: 0.18, half: 0.36, height: 0.5 },
  { y: 0.48, half: 0.24, height: 0.47 },
];

const PALETTES = {
  dark: {
    face: '#17643a',
    edge: '#74e6a5',
    trunk: '#7a5138',
    stand: '#39466b',
    guide: '#93a2b8',
    snow: '#e6eefa',
    red: '#e02f38',
    gold: '#e8a93a',
    bulb: '#ffd27a',
    star: '#f2b544',
    ambient: 0.5,
    key: 0.8,
    rim: 1.1,
    seam: 0.3,
    glow: 0.34,
    halo: 0.6,
  },
  light: {
    face: '#2f8659',
    edge: '#0b4a2d',
    trunk: '#8a6046',
    stand: '#8ea6cf',
    guide: '#4e6f96',
    snow: '#ffffff',
    red: '#d3242d',
    gold: '#dc9a22',
    bulb: '#ffbf1f',
    star: '#eaa21c',
    ambient: 0.68,
    key: 0.6,
    rim: 0.25,
    seam: 0.34,
    glow: 0.2,
    halo: 0.35,
  },
};

interface Hanging {
  at: Vector3;
  size: number;
}

interface Ball extends Hanging {
  red: boolean;
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

const between = (from: Vector3, to: Vector3, amount: number) => from.clone().lerp(to, amount);

const squareCorners = (half: number, y: number) => [
  new Vector3(-half, y, -half),
  new Vector3(half, y, -half),
  new Vector3(half, y, half),
  new Vector3(-half, y, half),
];

const buildTree = () => {
  const faces: Vector3[] = [];
  const shades: number[] = [];
  const edges: Vector3[] = [];
  const seams: Vector3[] = [];
  const snow: Vector3[] = [];
  const beads: Hanging[] = [];
  const bulbs: Vector3[] = [];
  const balls: Ball[] = [];

  const addFace = (points: Vector3[], tones: number[]) => {
    faces.push(...points);
    shades.push(...tones);
  };

  TIERS.forEach(({ y, half, height }, level) => {
    const apex = new Vector3(0, y + height, 0);
    const heart = new Vector3(0, y + 0.06, 0);
    const corners = squareCorners(half, y);
    const lips = squareCorners(half * 0.95, y - 0.045);

    corners.forEach((corner, side) => {
      const next = corners[(side + 1) % 4];
      const lip = lips[side];
      const lipNext = lips[(side + 1) % 4];
      const outward = between(corner, next, 0.5).setY(0).normalize();

      const onFace = (across: number, up: number, lift = 0) => {
        const point = between(between(corner, next, across), apex, up);
        point.addScaledVector(outward, lift);
        point.y += lift * 0.6;
        return point;
      };

      addFace([next, corner, apex], [1, 1, 0.35]);
      addFace([corner, next, lipNext, corner, lipNext, lip], [0.75, 0.75, 0.6, 0.75, 0.6, 0.6]);
      addFace([lip, lipNext, heart], [0.4, 0.4, 0.2]);
      edges.push(corner, next, corner, apex, lip, lipNext, corner, lip);

      seams.push(onFace(0.5, 0), onFace(0.5, 0.7));
      for (let up = 0.06; up < 0.62; up += 0.09) {
        const spine = onFace(0.5, up + 0.1);
        seams.push(spine, onFace(0.03, up), spine, onFace(0.97, up));
      }

      const teeth = level < 2 ? 8 : 6;
      const rise = (tooth: number) => (tooth % 2 ? 0.17 - 0.03 * ((tooth * 7 + side) % 3) : 0.07);
      for (let tooth = 0; tooth < teeth; tooth++) {
        const lowStart = onFace(tooth / teeth, 0, SNOW_LIFT);
        const lowEnd = onFace((tooth + 1) / teeth, 0, SNOW_LIFT);
        const highStart = onFace(tooth / teeth, rise(tooth), SNOW_LIFT);
        const highEnd = onFace((tooth + 1) / teeth, rise(tooth + 1), SNOW_LIFT);
        snow.push(lowEnd, lowStart, highStart, lowEnd, highStart, highEnd);
      }

      const sag = 0.1 * half + 0.03;
      const draped = (across: number, drop = 0) => {
        const point = between(lip, lipNext, across).addScaledVector(outward, 0.02);
        point.y -= sag * 4 * across * (1 - across) + drop;
        return point;
      };
      const beadCount = Math.round(half * 34);
      for (let bead = 1; bead < beadCount; bead++) {
        beads.push({ at: draped(bead / beadCount), size: BEAD_SIZE });
      }

      [0.18, 0.39, 0.61, 0.82].forEach((across) => bulbs.push(onFace(across, 0.24, BULB_LIFT)));
      bulbs.push(onFace(0, 0.2, BULB_LIFT), onFace(0, 0.42, BULB_LIFT));

      const even = (side + level) % 2 === 0;
      balls.push({
        at: new Vector3(lip.x, lip.y - 0.062, lip.z),
        size: 0.054 - level * 0.005,
        red: even,
      });
      if (level < TIERS.length - 1) {
        balls.push({ at: draped(0.5, 0.05), size: 0.04 - level * 0.003, red: !even });
      }
    });
  });

  return { faces, shades, edges, seams, snow, beads, bulbs, balls };
};

const starGeometry = (outer: number, inner: number, depth: number) => {
  const outline = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? inner : outer;
    return new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  });
  const front = new Vector3(0, 0, depth);
  const back = new Vector3(0, 0, -depth);
  const geometry = new BufferGeometry().setFromPoints(
    outline.flatMap((point, i) => {
      const next = outline[(i + 1) % 10];
      return [point, next, front, next, point, back];
    }),
  );
  geometry.computeVertexNormals();
  return geometry;
};

export default function mountTree(canvas: HTMLCanvasElement) {
  const host = canvas.parentElement ?? canvas;
  ColorManagement.enabled = false;

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 0.8, 0.1, 30);
  camera.position.set(0, 0.45, 5.4);
  camera.lookAt(0, -0.06, 0);
  const rig = new Group();
  scene.add(rig);

  const tree = buildTree();
  const lineCut = new Plane(new Vector3(0, -1, 0), GROUND_Y);
  const fillCut = new Plane(new Vector3(0, -1, 0), GROUND_Y);
  const solid = {
    flatShading: true,
    side: DoubleSide,
    clippingPlanes: [fillCut],
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  };
  const wire = (opacity: number) =>
    new LineBasicMaterial({ transparent: true, opacity, clippingPlanes: [lineCut] });

  const shell = new BufferGeometry().setFromPoints(tree.faces);
  shell.setAttribute(
    'color',
    new Float32BufferAttribute(
      tree.shades.flatMap((shade) => [shade, shade, shade]),
      3,
    ),
  );
  shell.computeVertexNormals();
  const faceMaterial = new MeshLambertMaterial({ vertexColors: true, ...solid });
  const edgeMaterial = wire(0.95);
  const seamMaterial = wire(0.3);

  const snowGeometry = new BufferGeometry().setFromPoints(tree.snow);
  snowGeometry.computeVertexNormals();
  const snowMaterial = new MeshLambertMaterial({
    flatShading: true,
    side: DoubleSide,
    clippingPlanes: [fillCut],
  });

  rig.add(
    new Mesh(shell, faceMaterial),
    new LineSegments(new BufferGeometry().setFromPoints(tree.edges), edgeMaterial),
    new LineSegments(new BufferGeometry().setFromPoints(tree.seams), seamMaterial),
    new Mesh(snowGeometry, snowMaterial),
  );

  const trunkMaterial = new MeshLambertMaterial(solid);
  const standMaterial = new MeshLambertMaterial(solid);
  const barkMaterial = wire(0.55);
  const addBlock = (top: number, bottom: number, height: number, y: number, material: Material) => {
    const geometry = new CylinderGeometry(top, bottom, height, 4);
    geometry.rotateY(Math.PI / 4);
    geometry.translate(0, y + height / 2, 0);
    rig.add(
      new Mesh(geometry, material),
      new LineSegments(new EdgesGeometry(geometry, 12), barkMaterial),
    );
  };
  addBlock(0.4, 0.4, 0.05, GROUND_Y, standMaterial);
  addBlock(0.28, 0.28, 0.05, GROUND_Y + 0.05, standMaterial);
  addBlock(0.12, 0.16, 0.42, GROUND_Y + 0.1, trunkMaterial);

  const plinth = squareCorners(0.62, GROUND_Y);
  const guideMaterial = new LineDashedMaterial({
    dashSize: 0.05,
    gapSize: 0.04,
    transparent: true,
    opacity: 0,
  });
  const guides = new LineSegments(
    new BufferGeometry().setFromPoints([
      ...plinth.flatMap((point, i) => [point, plinth[(i + 1) % 4]]),
      plinth[0],
      plinth[2],
      plinth[1],
      plinth[3],
    ]),
    guideMaterial,
  );
  guides.computeLineDistances();
  rig.add(guides);

  const redMaterial = new MeshPhongMaterial({ shininess: 80 });
  const goldMaterial = new MeshPhongMaterial({ shininess: 80 });
  const ballGeometry = new SphereGeometry(1, 20, 14);
  const capGeometry = new CylinderGeometry(0.26, 0.3, 0.34, 8).translate(0, 1.08, 0);
  const beadGeometry = new SphereGeometry(1, 8, 6);
  const hang = (items: Hanging[], geometry: BufferGeometry, material: Material) => {
    const mesh = new InstancedMesh(geometry, material, items.length);
    mesh.frustumCulled = false;
    rig.add(mesh);
    return { items, mesh };
  };
  const hung = [
    hang(
      tree.balls.filter((ball) => ball.red),
      ballGeometry,
      redMaterial,
    ),
    hang(
      tree.balls.filter((ball) => !ball.red),
      ballGeometry,
      goldMaterial,
    ),
    hang(tree.balls, capGeometry, goldMaterial),
    hang(tree.beads, beadGeometry, goldMaterial),
  ];
  const matrix = new Matrix4();
  const hangDecorations = (t: number) =>
    hung.forEach(({ items, mesh }) => {
      items.forEach(({ at, size }, i) => {
        const start = mix(FILL_START + 0.4, FILL_END, (at.y - GROUND_Y) / (STAR_Y - GROUND_Y));
        const scale = Math.max(0.0001, size * smooth(start, start + 0.4, t));
        mesh.setMatrixAt(i, matrix.makeScale(scale, scale, scale).setPosition(at));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });

  const softTexture = radialTexture();
  const bulbTexture = radialTexture([
    [0, 1],
    [0.13, 1],
    [0.22, 0.42],
    [0.55, 0.1],
    [1, 0],
  ]);

  const bulbGeometry = new BufferGeometry().setFromPoints(tree.bulbs);
  const bulbColors = new Float32BufferAttribute(new Float32Array(tree.bulbs.length * 4), 4);
  bulbGeometry.setAttribute('color', bulbColors);
  const bulbMaterial = new PointsMaterial({
    map: bulbTexture,
    size: 0.4,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  });
  rig.add(new Points(bulbGeometry, bulbMaterial));

  const starMaterial = new MeshPhongMaterial({
    flatShading: true,
    shininess: 60,
    side: DoubleSide,
  });
  const star = new Mesh(starGeometry(0.15, 0.064, 0.05), starMaterial);
  star.position.y = STAR_Y;

  const haloMaterial = new SpriteMaterial({
    map: softTexture,
    transparent: true,
    depthWrite: false,
  });
  const halo = new Sprite(haloMaterial);
  halo.position.set(0, STAR_Y, -0.1);

  const floorMaterial = new MeshBasicMaterial({
    map: softTexture,
    transparent: true,
    depthWrite: false,
  });
  const floor = new Mesh(new PlaneGeometry(1.8, 1.8), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = GROUND_Y - 0.003;
  scene.add(star, halo, floor);

  const ambient = new AmbientLight(0xffffff);
  const key = new DirectionalLight(0xfff1dc);
  key.position.set(-2, 2.6, 3.2);
  const rim = new DirectionalLight(0x6f9bff);
  rim.position.set(3, 0.6, -1.4);
  scene.add(ambient, key, rim);

  const bulbColor = new Color();
  let palette = PALETTES.dark;
  const applyPalette = () => {
    const light = document.documentElement.dataset.theme === 'light';
    palette = light ? PALETTES.light : PALETTES.dark;
    faceMaterial.color.set(palette.face);
    edgeMaterial.color.set(palette.edge);
    seamMaterial.color.set(palette.edge);
    seamMaterial.opacity = palette.seam;
    barkMaterial.color.set(palette.guide);
    trunkMaterial.color.set(palette.trunk);
    standMaterial.color.set(palette.stand);
    guideMaterial.color.set(palette.guide);
    snowMaterial.color.set(palette.snow);
    redMaterial.color.set(palette.red);
    redMaterial.emissive.set(palette.red).multiplyScalar(0.18);
    goldMaterial.color.set(palette.gold);
    goldMaterial.emissive.set(palette.gold).multiplyScalar(0.12);
    starMaterial.color.set(palette.star);
    starMaterial.emissive.set(palette.star).multiplyScalar(0.3);
    haloMaterial.color.set(palette.star);
    floorMaterial.color.set(palette.star);
    bulbColor.set(palette.bulb);
    ambient.intensity = palette.ambient * Math.PI;
    key.intensity = palette.key * Math.PI;
    rim.intensity = palette.rim * Math.PI;
    [haloMaterial, floorMaterial, bulbMaterial].forEach((material) => {
      material.blending = light ? NormalBlending : AdditiveBlending;
      material.needsUpdate = true;
    });
  };
  applyPalette();

  const span = STAR_Y - GROUND_Y + 0.02;
  let decorated = false;
  const update = (t: number) => {
    lineCut.constant = GROUND_Y - 0.01 + span * smooth(0, LINES_END, t);
    fillCut.constant = GROUND_Y - 0.01 + span * smooth(FILL_START, FILL_END, t);
    guideMaterial.opacity = 0.5 * smooth(0, 0.8, t);
    if (!decorated) {
      hangDecorations(t);
      decorated = t > FILL_END + 0.5;
    }

    const lit = smooth(FILL_END - 0.2, FILL_END + 0.9, t);
    tree.bulbs.forEach((_, i) => {
      const twinkle = 0.5 + 0.5 * Math.sin(t * (1.1 + (i % 5) * 0.23) + i * 2.4);
      bulbColors.setXYZW(i, bulbColor.r, bulbColor.g, bulbColor.b, lit * (0.3 + 0.7 * twinkle));
    });
    bulbColors.needsUpdate = true;

    const shine = smooth(FILL_END - 0.4, FILL_END + 0.3, t);
    const pulse = 0.9 + 0.1 * Math.sin(t * 1.6);
    star.scale.setScalar(Math.max(0.0001, shine));
    star.rotation.y = Math.sin(t * 0.7) * 0.4;
    halo.scale.setScalar(0.72 * pulse);
    haloMaterial.opacity = palette.halo * shine * pulse;
    floorMaterial.opacity = palette.glow * lit;

    rig.rotation.y = 0.5 + t * 0.2;
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderStill = () => {
    update(STILL_FRAME);
    renderer.render(scene, camera);
  };

  const fit = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (reducedMotion) renderStill();
  };
  fit();
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(host);

  const themeObserver = new MutationObserver(() => {
    applyPalette();
    if (reducedMotion) renderStill();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  let frame = 0;
  let elapsed = 0;
  let last = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    elapsed += last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    update(elapsed);
    renderer.render(scene, camera);
  };
  const start = () => {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  let visibilityObserver: IntersectionObserver | undefined;
  if (!reducedMotion) {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start();
      else stop();
    });
    visibilityObserver.observe(host);
  }

  return () => {
    stop();
    visibilityObserver?.disconnect();
    resizeObserver.disconnect();
    themeObserver.disconnect();
    hung.forEach(({ mesh }) => mesh.dispose());
    scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof LineSegments || object instanceof Points) {
        object.geometry.dispose();
        (object.material as Material).dispose();
      }
    });
    haloMaterial.dispose();
    softTexture.dispose();
    bulbTexture.dispose();
    renderer.dispose();
  };
}
