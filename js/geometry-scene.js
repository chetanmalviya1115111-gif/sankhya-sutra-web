import * as THREE from "../assets/vendor/three/three.module.js";
import { GLTFLoader } from "../assets/vendor/three/addons/loaders/GLTFLoader.js";

(() => {
  "use strict";

  const stage = document.querySelector("#geometry-stage");
  const canvas = document.querySelector("#geometry-canvas");
  const message = document.querySelector("#stage-message");
  const title = document.querySelector("#shape-title");
  const description = document.querySelector("#shape-description");
  const shapeButtons = [...document.querySelectorAll(".shape-button")];
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!stage || !canvas || typeof THREE.WebGLRenderer !== "function") return;

  const shapeInfo = {
    "morph-cube": {
      title: "A shape that keeps changing.",
      description: "Watch a cube shift through a thinner form and an angled ramp. The model's original morph animation plays in a gentle loop.",
      model: "../assets/models/AnimatedMorphCube.glb"
    },
    "color-cube": {
      title: "One solid, many faces.",
      description: "Turn a cube with contrasting face colors. A familiar solid becomes easier to inspect when you can rotate it in space.",
      model: "../assets/models/AnimatedColorsCube.glb"
    },
    icosahedron: {
      title: "Twenty triangular faces.",
      description: "An icosahedron brings triangles together to make one balanced three-dimensional solid.",
      geometry: "icosahedron"
    },
    "torus-knot": {
      title: "A curve wrapped in space.",
      description: "Follow the looping path as it travels around a torus. Rotate it to see how the curve crosses in three dimensions.",
      geometry: "torus-knot"
    }
  };

  const modelCache = new Map();
  const loader = new GLTFLoader();
  const clock = new THREE.Clock();
  let renderer;
  let scene;
  let camera;
  let modelPivot;
  let modelRoot;
  let orbitRig;
  let mixer = null;
  let activeClips = [];
  let resizeObserver;
  let visible = false;
  let loadSequence = 0;
  let loopActive = false;
  let reducedMotion = reduceMotionQuery.matches;
  let lastFrameTime = 0;
  let dragPoint = null;
  let pointerTarget = { x: 0, y: 0 };
  let dragRotation = { x: 0, y: 0 };

  try {
    const lowMemory = typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4;
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 700 && !lowMemory,
      powerPreference: "low-power",
      stencil: false,
      depth: true
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowMemory ? 1 : 1.45));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0, 6.4);

    scene.add(new THREE.HemisphereLight(0xdce8ff, 0x101b35, 2.15));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3, 5, 5);
    scene.add(keyLight);
    const blueFill = new THREE.PointLight(0x4775ff, 36, 12, 2);
    blueFill.position.set(3, -1, 3);
    scene.add(blueFill);
    const goldRim = new THREE.PointLight(0xffd85a, 25, 10, 2);
    goldRim.position.set(-3, 1, -2);
    scene.add(goldRim);

    orbitRig = new THREE.Group();
    scene.add(orbitRig);
    [
      { radius: 2.12, thickness: 0.009, color: 0x90b0ff, opacity: 0.3, x: 0.85, y: 0.08 },
      { radius: 2.48, thickness: 0.007, color: 0xffd85a, opacity: 0.23, x: 1.2, y: 0.6 }
    ].forEach((ringSpec, index) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(ringSpec.radius, ringSpec.thickness, 6, 112),
        new THREE.MeshBasicMaterial({ color: ringSpec.color, transparent: true, opacity: ringSpec.opacity, depthWrite: false })
      );
      ring.rotation.set(ringSpec.x, ringSpec.y, index * 0.56);
      ring.userData.orbitSpeed = index === 0 ? 0.025 : -0.018;
      orbitRig.add(ring);
    });

    modelPivot = new THREE.Group();
    scene.add(modelPivot);
    modelRoot = new THREE.Group();
    modelPivot.add(modelRoot);

    const resize = () => {
      const bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      camera.aspect = bounds.width / bounds.height;
      camera.position.z = bounds.width < 520 ? 7 : 6.4;
      camera.updateProjectionMatrix();
      renderer.setSize(bounds.width, bounds.height, false);
      renderFrame();
    };

    function disposeTree(root) {
      root.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => material.dispose());
        }
      });
    }

    function clearModel() {
      if (mixer) {
        mixer.stopAllAction();
        mixer = null;
      }
      activeClips = [];
      while (modelRoot.children.length) {
        const child = modelRoot.children[0];
        modelRoot.remove(child);
        if (!child.userData.sharedAsset) disposeTree(child);
      }
    }

    function addIcosahedron() {
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x7899ff,
        metalness: 0.24,
        roughness: 0.22,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
        flatShading: true
      });
      const solid = new THREE.Mesh(new THREE.IcosahedronGeometry(1.48, 0), material);
      modelRoot.add(solid);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(solid.geometry),
        new THREE.LineBasicMaterial({ color: 0xe3ebff, transparent: true, opacity: 0.7 })
      );
      edges.scale.setScalar(1.003);
      modelRoot.add(edges);

      const point = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0xffdd6b })
      );
      point.position.set(0, 1.5, 0);
      modelRoot.add(point);
    }

    function addTorusKnot() {
      const solid = new THREE.Mesh(
        new THREE.TorusKnotGeometry(1.05, 0.29, 144, 12, 2, 3),
        new THREE.MeshPhysicalMaterial({
          color: 0x5b81ed,
          metalness: 0.28,
          roughness: 0.2,
          clearcoat: 1,
          clearcoatRoughness: 0.17
        })
      );
      solid.rotation.set(0.2, 0.1, -0.18);
      modelRoot.add(solid);
      const accent = new THREE.Mesh(
        new THREE.TorusGeometry(1.87, 0.013, 6, 128),
        new THREE.MeshBasicMaterial({ color: 0xffdb64, transparent: true, opacity: 0.72 })
      );
      accent.rotation.set(0.94, 0.12, 0.38);
      modelRoot.add(accent);
    }

    async function getModel(url) {
      if (!modelCache.has(url)) modelCache.set(url, loader.loadAsync(new URL(url, import.meta.url).href));
      return modelCache.get(url);
    }

    async function selectShape(key) {
      const info = shapeInfo[key];
      if (!info) return;
      const request = ++loadSequence;
      shapeButtons.forEach((button) => {
        const selected = button.dataset.shape === key;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (title) title.textContent = info.title;
      if (description) description.textContent = info.description;
      stage.classList.remove("has-error");
      if (message) message.textContent = info.model ? "Loading the local 3D model…" : "Building the 3D geometry…";
      clearModel();

      try {
        if (info.model) {
          const gltf = await getModel(info.model);
          if (request !== loadSequence) return;
          const instance = gltf.scene.clone(true);
          const bounds = new THREE.Box3().setFromObject(instance);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const largestSide = Math.max(size.x, size.y, size.z) || 1;
          instance.position.sub(center);
          instance.scale.setScalar(2.35 / largestSide);
          instance.userData.sharedAsset = true;
          modelRoot.add(instance);
          if (gltf.animations.length) {
            activeClips = gltf.animations;
            mixer = new THREE.AnimationMixer(instance);
            if (!reducedMotion) activeClips.forEach((clip) => mixer.clipAction(clip).play());
          }
        } else if (info.geometry === "icosahedron") {
          addIcosahedron();
        } else {
          addTorusKnot();
        }

        if (request !== loadSequence) return;
        stage.classList.add("is-ready");
        renderFrame();
      } catch (error) {
        if (request !== loadSequence) return;
        console.error("Geometry model could not be loaded:", error);
        stage.classList.add("has-error");
        if (message) message.textContent = "This browser could not start the 3D model. The rest of SANKHYA SUTRA still works normally.";
      }
    }

    function renderFrame() {
      if (renderer && scene && camera) renderer.render(scene, camera);
    }

    function animate(time) {
      if (!visible || document.hidden) return;
      if (time - lastFrameTime >= 33) {
        const delta = Math.min(clock.getDelta(), 0.06);
        lastFrameTime = time;
        if (!reducedMotion) {
          modelPivot.rotation.y += delta * 0.19;
          modelPivot.rotation.x += (pointerTarget.y * 0.16 - modelPivot.rotation.x) * 0.045;
          modelPivot.rotation.y += (pointerTarget.x * 0.12) * 0.018;
          modelPivot.position.y = Math.sin(time * 0.00065) * 0.055;
          orbitRig.rotation.y += delta * 0.06;
          orbitRig.children.forEach((ring) => { ring.rotation.z += delta * ring.userData.orbitSpeed; });
          if (mixer) mixer.update(delta);
        }
        renderFrame();
      }
    }

    function startLoop() {
      if (loopActive || reducedMotion || !visible || document.hidden) return;
      loopActive = true;
      clock.start();
      renderer.setAnimationLoop((time) => {
        if (!visible || document.hidden || reducedMotion) {
          renderer.setAnimationLoop(null);
          loopActive = false;
          return;
        }
        animate(time);
      });
    }

    function stopLoop() {
      if (!loopActive) return;
      renderer.setAnimationLoop(null);
      loopActive = false;
      clock.stop();
    }

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }

    const visibilityObserver = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        renderFrame();
        startLoop();
      } else {
        stopLoop();
      }
    }, { threshold: 0.08 });
    visibilityObserver.observe(stage);

    shapeButtons.forEach((button) => button.addEventListener("click", () => selectShape(button.dataset.shape)));
    document.querySelector("#rotate-left")?.addEventListener("click", () => {
      modelPivot.rotation.y -= 0.45;
      renderFrame();
    });
    document.querySelector("#rotate-right")?.addEventListener("click", () => {
      modelPivot.rotation.y += 0.45;
      renderFrame();
    });

    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      dragRotation = { x: modelPivot.rotation.x, y: modelPivot.rotation.y };
      dragPoint = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      const bounds = canvas.getBoundingClientRect();
      pointerTarget = {
        x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
        y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
      };
      if (dragPoint) {
        const dx = event.clientX - dragPoint.x;
        const dy = event.clientY - dragPoint.y;
        dragRotation.y += dx * 0.009;
        dragRotation.x = THREE.MathUtils.clamp(dragRotation.x + dy * 0.008, -0.65, 0.65);
        modelPivot.rotation.y = dragRotation.y;
        modelPivot.rotation.x = dragRotation.x;
        dragPoint = { x: event.clientX, y: event.clientY };
        renderFrame();
      }
    });
    const endDrag = () => { dragPoint = null; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", () => { if (!dragPoint) pointerTarget = { x: 0, y: 0 }; });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (visible) startLoop();
    });
    reduceMotionQuery.addEventListener?.("change", (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stopLoop();
        if (mixer) mixer.stopAllAction();
        renderFrame();
      } else if (visible) {
        if (mixer) activeClips.forEach((clip) => mixer.clipAction(clip).play());
        startLoop();
      }
    });

    resize();
    selectShape("morph-cube");
    startLoop();

    window.addEventListener("pagehide", () => {
      stopLoop();
      visibilityObserver.disconnect();
      resizeObserver?.disconnect();
      clearModel();
      modelCache.forEach((promise) => {
        promise.then((gltf) => disposeTree(gltf.scene)).catch(() => {});
      });
      renderer.dispose();
    }, { once: true });
  } catch (error) {
    console.error("Three.js could not initialize:", error);
    stage.classList.add("has-error");
    if (message) message.textContent = "Interactive 3D is not available on this browser or device. You can still explore the rest of the site.";
  }
})();
