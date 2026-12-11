import { loadGLTF, loadAudio } from "/libs/loader.js";

const THREE = window.MINDAR.IMAGE.THREE; // use MindAR's own copy of three.js

// 2. SETTINGS --------------------------------------------------
const TARGET_FILE = "/assets/targets/pages.mind";
const MIN_ZOOM = 0.5;             // smallest: half the original size
const MAX_ZOOM = 3;               // biggest: three times the original size
const TURN_SPEED = 0.01;          // radians turned per pixel dragged
const MODEL_ROTATION_X = Math.PI / 2; // make characters rise from the page
const FADE_TIME = 0.3;             // seconds to blend between animations
const TAP_THRESHOLD = 8;           // maximum movement allowed for a tap

// 3. PAGE CONFIGURATION ----------------------------------------
// Each storybook page has its own image target, GLB model and narration.
const PAGES = [
  { targetIndex: 0, model: "/assets/models/1.glb", audio: "/assets/audio/sound/en/1.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 1, model: "/assets/models/2.glb", audio: "/assets/audio/sound/en/2.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 2, model: "/assets/models/3.glb", audio: "/assets/audio/sound/en/3.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 3, model: "/assets/models/4.glb", audio: "/assets/audio/sound/en/4.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 4, model: "/assets/models/5.glb", audio: "/assets/audio/sound/en/5.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 5, model: "/assets/models/6.glb", audio: "/assets/audio/sound/en/6.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 6, model: "/assets/models/7.glb", audio: "/assets/audio/sound/en/7.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 7, model: "/assets/models/8.glb", audio: "/assets/audio/sound/en/8.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 8, model: "/assets/models/9.glb", audio: "/assets/audio/sound/en/9.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 9, model: "/assets/models/10.glb", audio: "/assets/audio/sound/en/10.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 10, model: "/assets/models/11.glb", audio: "/assets/audio/sound/en/11.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 11, model: "/assets/models/12.glb", audio: "/assets/audio/sound/en/12.mp3", scale: 1.0, position: { x: 0, y: 0, z: 0.02 } }
];

// 4. GLOBAL VARIABLES -----------------------------------------
const status = document.querySelector("#status");
let activePage = null;
let pageObjects = [];

const loadingScreen = document.querySelector("#loading-screen");
const loadingText = document.querySelector("#loading-text");
const loadingProgress = document.querySelector("#loading-progress");
const loadingCount = document.querySelector("#loading-count");

// 5. CREATE THE AR ENGINE --------------------------------------
const initializeMindAR = () => {
  return new window.MINDAR.IMAGE.MindARThree({
    container: document.querySelector("#ar-container"),
    imageTargetSrc: TARGET_FILE,
    maxTrack: 1,

    // Reduce small tracking movements.
    filterMinCF: 0.0005,
    filterBeta: 1000
  });
};

// 6. LIGHTING --------------------------------------------------
const addLighting = (scene) => {
  const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
  scene.add(light);
};

// 7. LOAD THE MODEL AND AUDIO ----------------------------------
// Load the GLB and its narration audio together.
const loadModel = async (page) => {
  const [gltf, audioBuffer] = await Promise.all([
    loadGLTF(page.model),
    loadAudio(page.audio)
  ]);

  const model = gltf.scene;

  model.scale.setScalar(page.scale);
  model.position.set(page.position.x, page.position.y, page.position.z);
  model.rotation.x = MODEL_ROTATION_X;

  return { gltf, audioBuffer };
};

// 8. ANIMATION SYSTEM ------------------------------------------
// Models 1-4 and 6-12 play their animations automatically.
// Model 5 starts with Action1 and switches to Action2 when tapped.
const setupAnimations = (gltf, model, page) => {
  const mixer = new THREE.AnimationMixer(model);
  const clips = gltf.animations;

  let currentIndex = 0;
  let currentAction = null;
  let startIndex = 0;

  // Model 5: find Action1.
  if (page.targetIndex === 4) {
    const action1Index = clips.findIndex((clip) => clip.name === "Action1");
    startIndex = action1Index >= 0 ? action1Index : 0;

    // Start only Action1 initially.
    if (clips.length > 0) {
      currentIndex = startIndex;
      currentAction = mixer.clipAction(clips[currentIndex]);
      currentAction.play();
    }

  } else {
    // Other models: play all available animations automatically.
    clips.forEach((clip) => {
      mixer.clipAction(clip).play();
    });
  }

  // Called when Model 5 is tapped.
  const playNext = () => {
    if (page.targetIndex !== 4 || clips.length < 2) return;

    // Switch to the next animation.
    currentIndex = (currentIndex + 1) % clips.length;

    const nextAction = mixer.clipAction(clips[currentIndex]);

    currentAction.fadeOut(FADE_TIME);
    nextAction.reset().fadeIn(FADE_TIME).play();

    currentAction = nextAction;

    console.log(`Model 5 animation: ${clips[currentIndex].name}`);
  };

  // Reset Model 5 to Action1 when its image is detected again.
  const resetAnimation = () => {
    if (page.targetIndex !== 4 || clips.length < 2) return;

    currentIndex = startIndex;

    const startAction = mixer.clipAction(clips[currentIndex]);

    if (currentAction && currentAction !== startAction) {
      currentAction.fadeOut(FADE_TIME);
    }

    startAction.reset().fadeIn(FADE_TIME).play();
    currentAction = startAction;
  };

  return { mixer, playNext, resetAnimation };
};

// 9. STOP THE ACTIVE PAGE --------------------------------------
// Stop narration when another page is detected or the target is lost.
const stopActivePage = () => {
  if (!activePage) return;

  if (activePage.audio && activePage.audio.isPlaying) {
    activePage.audio.stop();
  }

  activePage = null;
};

// 10. ATTACH MODELS TO IMAGE TARGETS ---------------------------
// Each anchor connects one GLB model to its corresponding image.
const addModelToAnchor = (mindarThree, page, gltf, audioBuffer, listener) => {
  const anchor = mindarThree.addAnchor(page.targetIndex);
  const model = gltf.scene;

  anchor.group.add(model);

  // Initialise the model's animation system.
  const { mixer, playNext, resetAnimation } = setupAnimations(gltf, model, page);

  // Create positional narration audio for this page.
  const audio = new THREE.PositionalAudio(listener);
  audio.setBuffer(audioBuffer);
  audio.setRefDistance(4000);
  audio.setLoop(false);
  anchor.group.add(audio);

  const pageObject = {
    page: page,
    anchor: anchor,
    model: model,
    mixer: mixer,
    audio: audio,
    playNext: playNext,
    resetAnimation: resetAnimation,
    zoom: 1
  };

  pageObjects.push(pageObject);

  // TARGET FOUND: show the model and play narration.
  anchor.onTargetFound = () => {
    if (activePage && activePage !== pageObject) {
      stopActivePage();
    }

    activePage = pageObject;
    pageObject.zoom = 1;
    model.scale.setScalar(page.scale);

    // Reset Model 5 to Action1.
    pageObject.resetAnimation();

    if (status) {
      status.textContent = page.targetIndex === 4
         ? "🪽 TAP TO LET KONDIU FLY! - Drag to turn - Pinch to zoom"
        : "Drag to turn - Pinch to zoom";
    }

    if (listener.context.state === "running" && !audio.isPlaying) {
  audio.play();
}
  };

  // TARGET LOST: stop the narration.
  anchor.onTargetLost = () => {
    if (activePage === pageObject) {
      stopActivePage();
    }

    if (status) status.textContent = "Point the camera at the image";
  };
};

// 11. TOUCH / MOUSE CONTROLS -----------------------------------
// One finger: rotate the model.
// Two fingers: zoom the model.
// Tap Model 5: switch between Action1 and Action2.
const setupGestures = (renderer, camera) => {
  const container = document.querySelector("#ar-container");
  const pointers = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let lastX = 0;
  let lastDistance = 0;

  // Apply zoom while keeping the original model scale.
  const setZoom = (pageObject, value) => {
    pageObject.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    pageObject.model.scale.setScalar(pageObject.page.scale * pageObject.zoom);
  };

  // Calculate the distance between two fingers.
  const distance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  // Check whether the tap hits Model 5.
  const detectModelTap = (e) => {
    if (!activePage || activePage.page.targetIndex !== 4) return;

    const rect = renderer.domElement.getBoundingClientRect();

    // Ignore taps outside the AR canvas.
    if (
      e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom
    ) return;

    // Convert tap position to -1..+1 coordinates.
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Shoot an invisible ray from the camera.
    raycaster.setFromCamera(pointer, camera);

    // Check whether the ray hits Model 5.
    const hits = raycaster.intersectObject(activePage.model, true);

    if (hits.length > 0) {
      activePage.playNext();
    }
  };

  // POINTER DOWN: detect fingers or mouse.
  container.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false
    });

    lastX = e.clientX;

    if (pointers.size === 2) lastDistance = distance();
  });

  // POINTER MOVE: rotate or zoom the active model.
  window.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;

    const currentPointer = pointers.get(e.pointerId);

    pointers.set(e.pointerId, {
      ...currentPointer,
      x: e.clientX,
      y: e.clientY,
      moved: currentPointer.moved || Math.hypot(
        e.clientX - currentPointer.startX,
        e.clientY - currentPointer.startY
      ) > TAP_THRESHOLD
    });

    if (!activePage) return;

    if (pointers.size === 1) {
      // One finger: drag left/right to rotate the model.
      activePage.model.rotation.y += (e.clientX - lastX) * TURN_SPEED;
      lastX = e.clientX;
    } else if (pointers.size === 2) {
      // Two fingers: pinch to zoom.
      const currentDistance = distance();

      if (lastDistance > 0) {
        setZoom(activePage, activePage.zoom * (currentDistance / lastDistance));
      }

      lastDistance = currentDistance;
    }
  });

  // POINTER RELEASE: detect taps and remove released pointers.
  const release = (e) => {
    if (!pointers.has(e.pointerId)) return;

    const currentPointer = pointers.get(e.pointerId);

    // A short single-pointer interaction counts as a tap.
    if (pointers.size === 1 && !currentPointer.moved) {
      detectModelTap(e);
    }

    pointers.delete(e.pointerId);

    if (pointers.size === 1) {
      lastX = [...pointers.values()][0].x;
    }

    if (pointers.size === 0) lastDistance = 0;
  };

  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  // MOUSE WHEEL: zoom on a laptop or desktop.
  container.addEventListener("wheel", (e) => {
    if (!activePage) return;
    setZoom(activePage, activePage.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
  }, { passive: true });
};

// 12. RENDER LOOP ----------------------------------------------
// Update all model animations and render the AR scene continuously.
const startRenderingLoop = (renderer, scene, camera) => {
  const clock = new THREE.Clock();

  renderer.setAnimationLoop(() => {
    const delta = clock.getDelta();

    // Keep every model's animation running continuously.
    pageObjects.forEach((pageObject) => {
      pageObject.mixer.update(delta);
    });

    renderer.render(scene, camera);
  });
};

// 13. START EVERYTHING -----------------------------------------
const start = async () => {
    const mindarThree = initializeMindAR();
    const { renderer, scene, camera } = mindarThree;
    const listener = new THREE.AudioListener();
    camera.add(listener);

    addLighting(scene);

    // Load all 12 models and attach them to their image targets.
    for (let i = 0; i < PAGES.length; i++) {
        const page = PAGES[i];

        console.log(`Loading Page ${page.targetIndex + 1}...`);

        if (loadingText) {
            loadingText.textContent = "Loading your 3D models...";
        }

        if (loadingCount) {
            loadingCount.textContent =
                `Loading model ${i + 1} of ${PAGES.length}`;
        }

        const { gltf, audioBuffer } = await loadModel(page);
        addModelToAnchor(mindarThree, page, gltf, audioBuffer, listener);

        // Update loading progress.
        const progress = ((i + 1) / PAGES.length) * 100;

        if (loadingProgress) {
            loadingProgress.style.width = `${progress}%`;
        }
    }

    setupGestures(renderer, camera);

    // Resume audio after the user's first interaction.
const resumeAudio = async () => {
    await listener.context.resume();

    if (activePage && activePage.audio && !activePage.audio.isPlaying) {
        activePage.audio.play();
    }

    document.removeEventListener("pointerdown", resumeAudio);
};

document.addEventListener("pointerdown", resumeAudio);

    // Start the camera after all models are loaded.
    if (loadingText) {
        loadingText.textContent = "Starting your camera...";
    }

    if (loadingCount) {
        loadingCount.textContent = "Almost ready...";
    }

    if (status) status.textContent = "Starting camera...";

    await mindarThree.start();

    // Hide loading screen when AR is ready.
    if (loadingScreen) {
        loadingScreen.classList.add("hidden");
    }

    if (status) status.textContent = "Point the camera at the image";

    startRenderingLoop(renderer, scene, camera);
};

// 14. START WHEN PAGE IS READY -------------------------------
document.addEventListener("DOMContentLoaded", () => {
  start().catch((error) => {
    console.error("AR failed to start:", error);

    if (status) status.textContent = "AR could not start.";

    alert("AR could not start. Check camera permission and make sure the page uses HTTPS or localhost.");
  });
});
