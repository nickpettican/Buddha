import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getMode } from './mode.js';

// Per-mode stage lighting. Colours echo the CSS themes.
const LIGHTING = {
  sravaka: {
    ambient: [0xf5ecd4, 0.9],
    hemi: [0xfff3d6, 0x4a5d3a, 0.9],
    key: [0xffe8b8, 2.2, [4, 8, 6]],
    rim: [0x8aa06a, 0.8, [-6, 4, -4]],
    fog: [0xe7dcbe, 0.018],
    toneExposure: 1.1,
  },
  mahayana: {
    ambient: [0x2a3260, 0.7],
    hemi: [0x3d478c, 0x0a0e1e, 0.6],
    key: [0xffd98a, 2.6, [5, 9, 7]],
    rim: [0xc87ba8, 1.4, [-7, 5, -5]],
    fog: [0x0a0e1e, 0.02],
    toneExposure: 1.0,
  },
  vajrayana: {
    ambient: [0x101828, 0.5],
    hemi: [0x1a2a3a, 0x05060a, 0.4],
    key: [0x37e6d4, 2.2, [6, 7, 6]],
    rim: [0xe33fa1, 2.2, [-7, 4, -6]],
    fog: [0x05060a, 0.022],
    toneExposure: 1.15,
  },
};

// Camera anchors as fractions of the Buddha's bounding box height.
// dist multiplies the model's max dimension. Tuned by eye against the scan.
export const ANCHORS = {
  full:      { y: 0.52, dist: 1.1 },
  whole:     { y: 0.52, dist: 2.3 }, // landing's closing scene: room around him for the links
  crown:     { y: 0.97, dist: 0.18 },
  brow:      { y: 0.91, dist: 0.16 },
  eyes:      { y: 0.90, dist: 0.16 },
  face:      { y: 0.88, dist: 0.22 },
  mouth:     { y: 0.86, dist: 0.16 },
  ears:      { y: 0.89, dist: 0.22, side: 0.35 },
  throat:    { y: 0.82, dist: 0.2 },
  shoulders: { y: 0.76, dist: 0.35 },
  chest:     { y: 0.66, dist: 0.35 },
  torso:     { y: 0.55, dist: 0.4 },
  arms:      { y: 0.5, dist: 0.45, side: 0.3 },
  hands:     { y: 0.4, dist: 0.28 },
  hips:      { y: 0.36, dist: 0.4 },
  legs:      { y: 0.26, dist: 0.45 },
  feet:      { y: 0.17, dist: 0.32 },
};

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export async function createViewer(container, { withTree = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  // Lights, rebuilt on mode change.
  const rig = new THREE.Group();
  scene.add(rig);
  function relight(mode = getMode()) {
    rig.clear();
    const L = LIGHTING[mode];
    rig.add(new THREE.AmbientLight(...L.ambient));
    rig.add(new THREE.HemisphereLight(...L.hemi));
    const key = new THREE.DirectionalLight(L.key[0], L.key[1]);
    key.position.set(...L.key[2]).multiplyScalar(3);
    rig.add(key);
    const rim = new THREE.DirectionalLight(L.rim[0], L.rim[1]);
    rim.position.set(...L.rim[2]).multiplyScalar(3);
    rig.add(rim);
    scene.fog = new THREE.FogExp2(...L.fog);
    renderer.toneMappingExposure = L.toneExposure;
  }
  relight();
  window.addEventListener('modechange', () => relight());

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [buddhaGltf, treeGltf] = await Promise.all([
    loader.loadAsync('/models/buddha.glb'),
    withTree ? loader.loadAsync('/models/bodhi_tree.glb') : null,
  ]);

  const buddha = buddhaGltf.scene;
  buddha.rotation.y = -Math.PI / 2; // scan's front faces +X; turn it to +Z (camera)
  // The scan ships one untextured material; make it read as gilded bronze.
  buddha.traverse((o) => {
    if (o.isMesh) {
      o.material = new THREE.MeshStandardMaterial({
        color: 0xc99a3e, metalness: 0.85, roughness: 0.38,
      });
    }
  });

  // Normalise: centre on origin, feet at y=0, height = 10 units.
  const box = new THREE.Box3().setFromObject(buddha);
  const size = box.getSize(new THREE.Vector3());
  const scale = 10 / size.y;
  buddha.scale.setScalar(scale);
  box.setFromObject(buddha);
  const centre = box.getCenter(new THREE.Vector3());
  buddha.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
  scene.add(buddha);

  const bBox = new THREE.Box3().setFromObject(buddha);
  const bSize = bBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(bSize.x, bSize.y, bSize.z);

  if (treeGltf) {
    const tree = treeGltf.scene;
    tree.rotation.y = Math.PI / 5; // quarter-turn about vertical axis
    const tBox = new THREE.Box3().setFromObject(tree);
    const tSize = tBox.getSize(new THREE.Vector3());
    tree.scale.setScalar((bSize.y * 14) / tSize.y);
    tBox.setFromObject(tree);
    const tCentre = tBox.getCenter(new THREE.Vector3());
    tree.position.sub(new THREE.Vector3(tCentre.x, tBox.min.y + 22, tCentre.z));
    tree.position.z -= maxDim * 0.85; // behind the Buddha
    scene.add(tree);
  }

  // Anchor helpers -----------------------------------------------------
  function anchorPoint(name) {
    const a = ANCHORS[name] || ANCHORS.full;
    return {
      target: new THREE.Vector3(
        (a.side || 0) * bSize.x, bBox.min.y + a.y * bSize.y, 0),
      dist: a.dist * maxDim,
    };
  }

  const camState = {
    pos: new THREE.Vector3(0, bSize.y * 0.6, maxDim * 1.1),
    target: new THREE.Vector3(0, bSize.y * 0.55, 0),
  };
  let tween = null;

  function poseFor(name, azimuth = 0.25) {
    const { target, dist } = anchorPoint(name);
    // Keep the camera outside the mesh: clear the model's front half-depth first.
    const d = dist + bSize.z * 0.6;
    const pos = new THREE.Vector3(
      Math.sin(azimuth) * d, target.y + d * 0.12, Math.cos(azimuth) * d);
    return { pos, target };
  }

  function focus(name, { azimuth = 0.25, duration = 1400 } = {}) {
    const to = poseFor(name, azimuth);
    tween = {
      fromPos: camState.pos.clone(), fromTarget: camState.target.clone(),
      toPos: to.pos, toTarget: to.target,
      start: performance.now(), duration,
    };
  }

  // Instant setter used by scroll-driven pages.
  function setPose(pos, target) {
    tween = null;
    camState.pos.copy(pos);
    camState.target.copy(target);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const frameHooks = [];
  renderer.setAnimationLoop((t) => {
    if (tween) {
      const k = Math.min(1, (t - tween.start) / tween.duration);
      const e = easeInOut(k);
      camState.pos.lerpVectors(tween.fromPos, tween.toPos, e);
      camState.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      if (k >= 1) tween = null;
    }
    camera.position.copy(camState.pos);
    camera.lookAt(camState.target);
    frameHooks.forEach((fn) => fn(t));
    renderer.render(scene, camera);
  });

  return {
    scene, camera, renderer, buddha,
    bSize, maxDim,
    focus, setPose, poseFor,
    onFrame: (fn) => frameHooks.push(fn),
  };
}
