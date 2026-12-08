// Structural model viewer: one GLB, its node groups ("<category>|<level>") toggled by the layer buttons.
// Renders on demand: a frame is drawn only when the view changes, the model turns, or the layers change.
// The slow turn has a pause button, stops when the stage is off screen or the tab is hidden, and is
// off under prefers-reduced-motion (the model stays visible and can still be turned by hand).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Hero use (data-model-interact="none"): no drag or zoom, so the page still scrolls over it; data-model-gate is a
// media query the 3D needs (otherwise the still image under it stays); data-model-lazy waits for the page to load;
// data-model-offset="x y" shifts the picture by fractions of the frame (the model beside or above the words).
document.querySelectorAll("[data-model]").forEach((stage) => {
  const gate = stage.dataset.modelGate;
  if (gate && !matchMedia(gate).matches) return;
  if (!("modelLazy" in stage.dataset)) return init(stage);
  const go = () => (window.requestIdleCallback ? requestIdleCallback(() => init(stage), { timeout: 1500 }) : setTimeout(() => init(stage), 200));
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
});

function init(stage) {
  const interact = stage.dataset.modelInteract !== "none";
  const offWide = (stage.dataset.modelOffset || "0 0").split(" ").map(Number);
  const offTall = (stage.dataset.modelOffsetTall || "0 0").split(" ").map(Number);   // a portrait frame
  const hero = stage.closest(".hero");
  const fit = Number(stage.dataset.modelFit) || 1;      // > 1 stands the camera further back
  const canvas = stage.querySelector("canvas");
  const status = stage.querySelector("[data-model-status]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    stage.dataset.modelError = "webgl";
    if (status) status.textContent = "This browser can't show the 3D model (WebGL is off or unavailable).";
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  let dprCap = Math.min(window.devicePixelRatio || 1, 2);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;              // the room light alone washes the paint out
  pmrem.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-40, 60, 30);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xb8b4aa, 0.6));

  // render-loop state first: the turn button and observers below call requestRender() straight away
  let pending = false, last = performance.now(), slowFrames = 0;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 2000);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = interact;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;          // never below the ground
  controls.autoRotateSpeed = 0.6;
  controls.addEventListener("change", requestRender);
  let userMoved = false;                             // until the visitor moves the camera, a resize re-frames
  controls.addEventListener("start", () => { userMoved = true; setTurning(false, false); });

  // ---- the turn: on by default unless reduced motion; the button pauses and resumes it
  const turnBtn = stage.querySelector("[data-model-turn]");
  let wantTurn = !reduce.matches;
  function setTurning(on, fromButton = true) {
    wantTurn = on;
    if (turnBtn) {
      turnBtn.setAttribute("aria-pressed", String(!on));
      turnBtn.textContent = on ? "Pause turning" : "Turn the model";
    }
    if (on) requestRender();
  }
  if (turnBtn) turnBtn.hidden = false;               // (a hero keeps it hidden until the 3D is running)
  turnBtn?.addEventListener("click", () => setTurning(!wantTurn));
  reduce.addEventListener?.("change", () => setTurning(!reduce.matches));
  setTurning(wantTurn);

  // ---- visibility: no frames while off screen or hidden
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) requestRender(); }, { threshold: 0.05 }).observe(stage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) requestRender(); });

  // ---- size
  function resize() {
    const r = stage.querySelector(".model__canvas").getBoundingClientRect();
    renderer.setPixelRatio(dprCap);
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(r.height, 1);
    // a landscape frame takes data-model-offset, a portrait one data-model-offset-tall
    const [offX, offY] = camera.aspect > 1.2 ? offWide : offTall;
    if (offX || offY) camera.setViewOffset(r.width, r.height, -offX * r.width, -offY * r.height, r.width, r.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (modelRoot && !userMoved) frameModel(modelRoot);
    requestRender();
  }
  new ResizeObserver(resize).observe(stage.querySelector(".model__canvas"));

  // ---- render loop (on demand)
  function requestRender() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(frame);
  }
  function frame(now) {
    pending = false;
    if (!onScreen || document.hidden || hero?.classList.contains("is-playing")) return;
    const dt = now - last; last = now;
    if (dt > 40 && dprCap > 1) { if (++slowFrames > 20) { dprCap = Math.max(1, dprCap - 0.5); slowFrames = 0; resize(); } }
    else slowFrames = 0;
    controls.autoRotate = wantTurn;
    const moving = controls.update();
    renderer.render(scene, camera);
    if (wantTurn || moving) requestRender();
  }

  // ---- model
  const groups = new Map();                            // category -> [Object3D]
  const loader = new GLTFLoader();
  loader.load(stage.dataset.model, (gltf) => {
    const root = gltf.scene;
    root.traverse((o) => {
      if (!o.isMesh) return;
      const cat = (o.name || o.parent?.name || "").split("|")[0];
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(o);
      o.material.side = THREE.DoubleSide;
    });
    scene.add(root);
    modelRoot = root;
    frameModel(root);
    stage.dataset.modelReady = "";
    if (status) status.textContent = "";
    wireLayers();
    requestRender();
  }, undefined, () => {
    stage.dataset.modelError = "load";
    if (status) status.textContent = "The model didn't load. Reload the page to try again.";
  });

  let home = null, modelRoot = null;
  function frameModel(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
    const radius = size.length() / 2;
    // fit the bounding sphere in the NARROWER of the two fields of view (a phone is portrait)
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const dist = radius / Math.sin(Math.min(vfov, hfov) / 2) * (camera.aspect < 1 ? 0.8 : 0.72) * fit;
    controls.target.copy(centre);
    camera.position.copy(centre).add(new THREE.Vector3(-0.62, 0.42, 0.66).normalize().multiplyScalar(dist));
    camera.near = dist / 100; camera.far = dist * 10; camera.updateProjectionMatrix();
    controls.minDistance = radius * 0.25; controls.maxDistance = dist * 2.2;
    home = { pos: camera.position.clone(), target: centre.clone() };
    controls.update();
  }
  stage.querySelector("[data-model-reset]")?.addEventListener("click", () => {
    if (!home) return;
    userMoved = false; frameModel(modelRoot); requestRender();
  });

  function wireLayers() {
    stage.querySelectorAll("[data-layer]").forEach((btn) => {
      const cats = btn.dataset.layer.split(" ");
      const present = cats.some((c) => groups.has(c));
      btn.hidden = !present;
      btn.setAttribute("aria-pressed", "true");
      btn.addEventListener("click", () => {
        const on = btn.getAttribute("aria-pressed") !== "true";
        btn.setAttribute("aria-pressed", String(on));
        cats.forEach((c) => (groups.get(c) || []).forEach((o) => (o.visible = on)));
        requestRender();
      });
    });
  }
}
