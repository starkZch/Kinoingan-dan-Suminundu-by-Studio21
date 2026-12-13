
import { loadGLTF, loadAudio } from "./libs/loader.js";

const THREE = window.MINDAR.IMAGE.THREE; // use MindAR's own copy of three.js


// 1. SETTINGS --------------------------------------------------

const LANGUAGE = window.AR_LANGUAGE || "en";
const TARGET_FILE = "./assets/targets/pages.mind";

const MIN_ZOOM = 0.5;                  // smallest: half the original size
const MAX_ZOOM = 3;                    // biggest: three times the original size
const AUTO_ROTATION_SPEED = 0.2;       // automatic rotation speed in radians per second
const MODEL_ROTATION_X = Math.PI / 2;  // make characters rise from the page
const FADE_TIME = 0.3;                 // seconds to blend between animations
const TAP_THRESHOLD = 8;               // maximum movement allowed for a tap
const REPLAY_DELAY = 3000;             // milliseconds between narration plays
const STATUS_FADE_TIME = 500;          // milliseconds for camera instruction fade


// 2. LANGUAGE SETTINGS ----------------------------------------

const TEXT = {
  en: {
    pointCamera: "Point the camera at the image",
    drag: "Watch the model spin • Pinch to zoom",
    fly: "🪽 Tap to let Kondiu fly • Tap again to reset • Watch it spin • Pinch to zoom",
    loading: (page) => `Loading Page ${page}...`,
    modelError: "The 3D model could not be loaded.",
    audioError: "The narration could not be loaded.",
    preparing: "Preparing your AR experience...",
    preparingPages: "Preparing storybook pages...",
    startingCamera: "Starting your camera...",
    almostReady: "Almost ready...",
    cameraStarting: "Starting camera...",
    stopped: "AR experience stopped. You may close this page.",
    failed: "AR could not start."
  },

  bm: {
    pointCamera: "Halakan kamera ke arah imej",
    drag: "Perhatikan model berputar • Cubit untuk zum",
    fly: "🪽 Ketik untuk membuat Kondiu terbang • Ketik lagi untuk kembali ke posisi asal • Perhatikan model berputar • Cubit untuk zum",
    loading: (page) => `Memuatkan Halaman ${page}...`,
    modelError: "Model 3D tidak dapat dimuatkan.",
    audioError: "Narasi tidak dapat dimuatkan.",
    preparing: "Sedang menyediakan pengalaman AR anda...",
    preparingPages: "Sedang menyediakan halaman buku cerita...",
    startingCamera: "Sedang memulakan kamera anda...",
    almostReady: "Hampir selesai...",
    cameraStarting: "Sedang memulakan kamera...",
    stopped: "Pengalaman AR telah dihentikan. Anda boleh menutup halaman ini.",
    failed: "Pengalaman AR tidak dapat dimulakan."
  },

  dusun: {
    pointCamera: "将摄像头对准图片",
    drag: "观看模型旋转 • 双指捏合以缩放",
    fly: "🪽 点击让 Kondiu 飞翔 • 再次点击以恢复原位 • 观看模型旋转 • 双指捏合以缩放",
    loading: (page) => `正在加载第 ${page} 页...`,
    modelError: "无法加载 3D 模型。",
    audioError: "无法加载旁白。",
    preparing: "正在准备您的 AR 体验...",
    preparingPages: "正在准备故事书页面...",
    startingCamera: "正在启动摄像头...",
    almostReady: "即将完成...",
    cameraStarting: "正在启动摄像头...",
    stopped: "AR 体验已停止。您可以关闭此页面。",
    failed: "无法启动 AR 体验。"
  }
};


const getText = (key, ...args) => {

  const languageText = TEXT[LANGUAGE] || TEXT.en;
  const value = languageText[key] ?? TEXT.en[key];

  return typeof value === "function" ? value(...args) : value;
};


// 3. PAGE CONFIGURATION ---------------------------------------

// Each storybook page has its own image target, GLB model and narration.

const PAGES = [
  { targetIndex: 0, model: "./assets/models/1.glb", audio: `./assets/audio/sound/${LANGUAGE}/1.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 1, model: "./assets/models/2.glb", audio: `./assets/audio/sound/${LANGUAGE}/2.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 2, model: "./assets/models/3.glb", audio: `./assets/audio/sound/${LANGUAGE}/3.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 3, model: "./assets/models/4.glb", audio: `./assets/audio/sound/${LANGUAGE}/4.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 4, model: "./assets/models/5.glb", audio: `./assets/audio/sound/${LANGUAGE}/5.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 5, model: "./assets/models/6.glb", audio: `./assets/audio/sound/${LANGUAGE}/6.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 6, model: "./assets/models/7.glb", audio: `./assets/audio/sound/${LANGUAGE}/7.mp3`, scale: 0.11, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 7, model: "./assets/models/8.glb", audio: `./assets/audio/sound/${LANGUAGE}/8.mp3`, scale: 0.11, position: { x: 0, y: 0.1, z: 0.02 } },
  { targetIndex: 8, model: "./assets/models/9.glb", audio: `./assets/audio/sound/${LANGUAGE}/9.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 9, model: "./assets/models/10.glb", audio: `./assets/audio/sound/${LANGUAGE}/10.mp3`, scale: 0.6, position: { x: 0.0, y: 0.0, z: 0.02 } },
  { targetIndex: 10, model: "./assets/models/11.glb", audio: `./assets/audio/sound/${LANGUAGE}/11.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 11, model: "./assets/models/12.glb", audio: `./assets/audio/sound/${LANGUAGE}/12.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } }
];


// 4. GLOBAL VARIABLES -----------------------------------------

const status = document.querySelector("#status");
const spatialHint = document.querySelector("#spatial-hint");
const replayButton = document.querySelector("#replay-audio");

const REPLAY_BUTTON_DELAY = 4000;

let replayButtonTimer = null;
let spatialHintShown = false;
let spatialHintTimer = null;

let activePage = null;
let loadingTargetIndex = null;
let detectedTargetIndex = null;

let loadRequestId = 0;
let targetStatusTimer = null;

let isExiting = false;

let mindarThreeInstance = null;
let audioListener = null;

const anchors = [];

const loadingScreen = document.querySelector("#loading-screen");
const loadingText = document.querySelector("#loading-text");
const loadingProgress = document.querySelector("#loading-progress");
const loadingCount = document.querySelector("#loading-count");
const exitButton = document.querySelector("#exit-ar");


// 4.1. STATUS MESSAGE SYSTEM ----------------------------------

// Update a status message and make sure it is visible.

const setStatus = (message) => {

  if (!status) return;

  status.textContent = message;
  status.classList.remove("status-hidden");
};


// Show the camera instruction in the selected language.

const showCameraInstruction = () => {

  setStatus(getText("pointCamera"));
};


// Fade out the camera instruction.

const hideCameraInstruction = () => {

  if (!status) return;

  status.classList.add("status-hidden");
};


// Cancel a pending status transition.

const clearTargetStatusTimer = () => {

  if (targetStatusTimer) {

    clearTimeout(targetStatusTimer);
    targetStatusTimer = null;
  }
};


// 4.2. SPATIAL AUDIO NOTIFICATION -----------------------------

// Show the spatial audio notification only once.

const showSpatialHint = () => {

  if (spatialHintShown || !spatialHint) return;

  spatialHintShown = true;
  spatialHint.classList.add("visible");

  spatialHintTimer = setTimeout(() => {

    spatialHint.classList.remove("visible");
    spatialHintTimer = null;

  }, 10000);
};


// 4.3. REPLAY BUTTON ------------------------------------------

// Show the replay button temporarily.

const showReplayButton = () => {

  if (!replayButton || !activePage) return;

  replayButton.classList.remove("idle");

  if (replayButtonTimer) {
    clearTimeout(replayButtonTimer);
  }

  replayButtonTimer = setTimeout(() => {

    replayButton.classList.add("idle");
    replayButtonTimer = null;

  }, REPLAY_BUTTON_DELAY);
};


// 5. CREATE THE AR ENGINE -------------------------------------

const initializeMindAR = () => {

  return new window.MINDAR.IMAGE.MindARThree({

    container: document.querySelector("#ar-container"),
    imageTargetSrc: TARGET_FILE,
    maxTrack: 1,
    filterMinCF: 0.0001,
    filterBeta: 1000,
    missTolerance: 2

  });
};


// 6. LIGHTING -------------------------------------------------

const addLighting = (scene) => {

  const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);

  scene.add(light);
};


// 7. LOAD THE MODEL -------------------------------------------

// Load only the GLB model belonging to the detected page.

const loadModel = async (page) => {

  const gltf = await loadGLTF(page.model);
  const model = gltf.scene;

  model.scale.setScalar(page.scale);

  model.position.set(
    page.position.x,
    page.position.y,
    page.position.z
  );

  model.rotation.x = MODEL_ROTATION_X;

  return gltf;
};


// 8. ANIMATION SYSTEM -----------------------------------------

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

    const action1Index = clips.findIndex(
      (clip) => clip.name === "Action1"
    );

    startIndex = action1Index >= 0 ? action1Index : 0;
  }


  // Start animations when the page is activated.

  const startAnimations = () => {

    mixer.stopAllAction();

    if (page.targetIndex === 4) {

      // Model 5: start only Action1.

      if (clips.length > 0) {

        currentIndex = startIndex;
        currentAction = mixer.clipAction(clips[currentIndex]);

        currentAction.reset().play();
      }

    } else {

      // Other models: play all available animations automatically.

      clips.forEach((clip) => {

        mixer.clipAction(clip).reset().play();

      });
    }
  };


  // Called when Model 5 is tapped.

  const playNext = () => {

    if (
      page.targetIndex !== 4 ||
      clips.length < 2 ||
      !currentAction
    ) {
      return;
    }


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

    if (page.targetIndex !== 4 || clips.length < 3) return;

    currentIndex = startIndex;

    mixer.stopAllAction();

    const startAction = mixer.clipAction(clips[currentIndex]);

    startAction.reset().play();

    currentAction = startAction;
  };


  // Stop all animations when the target is lost.

  const stopAnimations = () => {

    mixer.stopAllAction();
    currentAction = null;
  };


  return {
    mixer,
    playNext,
    resetAnimation,
    startAnimations,
    stopAnimations
  };
};


// 9. RESOURCE CLEANUP -----------------------------------------

// Release geometries, materials and textures to prevent
// unused GLB resources from accumulating.

const disposeModel = (model) => {

  if (!model) return;

  model.traverse((object) => {

    if (object.geometry) {
      object.geometry.dispose();
    }

    if (object.material) {

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      materials.forEach((material) => {

        // Dispose textures used by the material.

        Object.values(material).forEach((value) => {

          if (value && value.isTexture) {
            value.dispose();
          }

        });

        material.dispose();
      });
    }
  });

  model.removeFromParent();
};


// 10. STOP THE ACTIVE PAGE ------------------------------------

// Stop narration, animations and remove the previous model.
// The camera and MindAR tracking remain active.

const stopNarration = (pageObject) => {

  pageObject.playbackId++;

  if (pageObject.replayTimer) {

    clearTimeout(pageObject.replayTimer);
    pageObject.replayTimer = null;
  }

  if (pageObject.audio && pageObject.audio.isPlaying) {
    pageObject.audio.stop();
  }

  pageObject.playCount = 0;
};


const stopActivePage = () => {

  if (!activePage) return;

  const pageObject = activePage;


  // Stop narration and cancel pending replays.

  stopNarration(pageObject);


  // Hide the replay button.

  if (replayButton) {

    replayButton.hidden = true;
    replayButton.classList.remove("idle");
  }

  if (replayButtonTimer) {

    clearTimeout(replayButtonTimer);
    replayButtonTimer = null;
  }


  // Stop model animations.

  pageObject.stopAnimations();


  // Remove the rotation pivot from the image anchor.

  if (pageObject.pivot) {
    pageObject.pivot.removeFromParent();
  }


  // Remove the model from its pivot.

  pageObject.model.removeFromParent();


  // Release model GPU resources.

  disposeModel(pageObject.model);


  // Disconnect and remove positional audio.

  if (pageObject.audio) {

    pageObject.audio.disconnect();
    pageObject.audio.removeFromParent();
  }


  // Clear references to audio resources.

  pageObject.audioBuffer = null;
  pageObject.audio = null;
  pageObject.disposed = true;


  // Release animation mixer references.

  pageObject.mixer.stopAllAction();
  pageObject.mixer.uncacheRoot(pageObject.model);

  activePage = null;

  console.log("Previous AR model removed and resources released.");
};


// 11. IMAGE ANCHORS AND MODEL ATTACHMENT ----------------------

// Create all 12 image anchors before starting the camera.

const createAnchors = (mindarThree) => {

  PAGES.forEach((page) => {

    const anchor = mindarThree.addAnchor(page.targetIndex);

    anchors[page.targetIndex] = anchor;


    // TARGET FOUND.

    anchor.onTargetFound = () => {

      if (isExiting) return;

      console.log(`Page ${page.targetIndex + 1} detected.`);

      detectedTargetIndex = page.targetIndex;


      // Stop the previous model when another page is detected.

      if (
        activePage &&
        activePage.page.targetIndex !== page.targetIndex
      ) {
        stopActivePage();
      }


      // The same page is already active.

      if (
        activePage &&
        activePage.page.targetIndex === page.targetIndex
      ) {
        return;
      }


      // The same page is already being downloaded.

      if (loadingTargetIndex === page.targetIndex) {
        return;
      }


      // Fade out the camera instruction.

      hideCameraInstruction();


      // Cancel any previous pending status transition.

      clearTargetStatusTimer();


      // Wait for the fade-out before starting the loading message.

      targetStatusTimer = setTimeout(() => {

        targetStatusTimer = null;


        // Only load the model if the same image is still detected.

        if (
          !isExiting &&
          detectedTargetIndex === page.targetIndex &&
          (
            !activePage ||
            activePage.page.targetIndex !== page.targetIndex
          )
        ) {
          loadPageModel(page);
        }

      }, STATUS_FADE_TIME);
    };


    // TARGET LOST.

    anchor.onTargetLost = () => {

      console.log(`Page ${page.targetIndex + 1} lost.`);


      // Clear the detected page.

      if (detectedTargetIndex === page.targetIndex) {

        detectedTargetIndex = null;


        // Cancel a pending status transition.

        clearTargetStatusTimer();
      }


      // Cancel a pending model download if the target disappears.

      if (loadingTargetIndex === page.targetIndex) {

        loadRequestId++;
        loadingTargetIndex = null;
      }


      // Remove the current model immediately.

      if (
        activePage &&
        activePage.page.targetIndex === page.targetIndex
      ) {
        stopActivePage();
      }


      // Show the camera instruction only when no image is detected.

      if (!isExiting && detectedTargetIndex === null) {
        showCameraInstruction();
      }
    };

  });
};


// 12. LOAD THE DETECTED PAGE MODEL ----------------------------

// Load a model only when its corresponding page is detected.

const loadPageModel = async (page) => {

  const requestId = ++loadRequestId;

  loadingTargetIndex = page.targetIndex;


  // Show the loading message.

  setStatus(getText("loading", page.targetIndex + 1));

  console.log(`Loading Page ${page.targetIndex + 1}...`);


  try {

    // Download the requested GLB.

    const gltf = await loadModel(page);


    // Check whether the target is still active.

    if (
      requestId !== loadRequestId ||
      detectedTargetIndex !== page.targetIndex ||
      isExiting
    ) {

      // The user moved away before loading finished.

      disposeModel(gltf.scene);

      console.log(`Page ${page.targetIndex + 1} loading cancelled.`);

      return;
    }


    // Attach the model to its image anchor.

    const pageObject = addModelToAnchor(page, gltf, audioListener);

    activatePage(pageObject);


  } catch (error) {

    console.error(
      `Failed to load Page ${page.targetIndex + 1}:`,
      error
    );


    if (detectedTargetIndex === page.targetIndex && !isExiting) {
      setStatus(getText("modelError"));
    }


  } finally {

    // Clear the loading state only for the latest request.

    if (requestId === loadRequestId) {
      loadingTargetIndex = null;
    }
  }
};


// 13. MODEL ATTACHMENT ----------------------------------------

// Attach a downloaded GLB to its existing image anchor.
// The pivot uses the model's Blender origin as its rotation centre.

const addModelToAnchor = (page, gltf, listener) => {

  const anchor = anchors[page.targetIndex];
  const model = gltf.scene;


  // Create a pivot at the model's configured position.

  const pivot = new THREE.Group();

  pivot.position.copy(model.position);


  // Move the model to the pivot's centre.

  model.position.set(0, 0, 0);


  // Attach the pivot and model to the image anchor.

  anchor.group.add(pivot);

  pivot.add(model);


  // Initialise the model's animation system.

  const {
    mixer,
    playNext,
    resetAnimation,
    startAnimations,
    stopAnimations
  } = setupAnimations(gltf, model, page);


  // Create positional narration audio.

  const audio = new THREE.PositionalAudio(listener);

  audio.setRefDistance(2000);
  audio.setLoop(false);

  anchor.group.add(audio);


  const pageObject = {
    page: page,
    anchor: anchor,
    pivot: pivot,
    model: model,
    mixer: mixer,
    audio: audio,
    audioBuffer: null,
    audioPromise: null,
    listener: listener,
    playNext: playNext,
    resetAnimation: resetAnimation,
    startAnimations: startAnimations,
    stopAnimations: stopAnimations,
    playCount: 0,
    replayTimer: null,
    playbackId: 0,
    zoom: 1,
    disposed: false
  };

  console.log(`Page ${page.targetIndex + 1} model ready.`);

  return pageObject;
};


// 14. ACTIVATE THE DETECTED PAGE ------------------------------

// Activate a page when its image is detected.

const activatePage = (pageObject) => {

  if (isExiting || pageObject.disposed) return;


  if (activePage && activePage !== pageObject) {
    stopActivePage();
  }

  activePage = pageObject;


  // Reset the automatic rotation and zoom.

  pageObject.zoom = 1;

  pageObject.pivot.rotation.set(0, 0, 0);
  pageObject.pivot.scale.setScalar(1);


  // Show the replay button temporarily.

  if (replayButton) {

    replayButton.hidden = false;
    showReplayButton();
  }


  // Show the spatial audio notification.

  showSpatialHint();


  // Start the model animations.

  pageObject.startAnimations();


  // Display the appropriate model instructions.

  setStatus(
    pageObject.page.targetIndex === 4
      ? getText("fly")
      : getText("drag")
  );


  // Load and play narration when needed.

  playPageAudio(pageObject);
};


// 15. AUDIO SYSTEM --------------------------------------------

// Load narration only when its page is scanned.

const playPageAudio = async (pageObject, restart = false) => {

  try {

    // Do not load audio for an inactive model.

    if (activePage !== pageObject || pageObject.disposed) return;


    // Restart the narration sequence when requested.

    if (restart) {

      stopNarration(pageObject);

    } else if (
      pageObject.playCount > 0 ||
      pageObject.replayTimer ||
      pageObject.audio.isPlaying
    ) {

      return;
    }


    const playbackId = pageObject.playbackId;


    // Download the narration if it hasn't been loaded yet.

    if (!pageObject.audioBuffer) {

      if (!pageObject.audioPromise) {

        pageObject.audioPromise = loadAudio(pageObject.page.audio)
          .then((buffer) => {

            pageObject.audioBuffer = buffer;

            return buffer;
          })
          .finally(() => {

            pageObject.audioPromise = null;
          });
      }

      await pageObject.audioPromise;
    }


    // Only play if this page is still active.

    if (
      activePage !== pageObject ||
      pageObject.disposed ||
      playbackId !== pageObject.playbackId ||
      !pageObject.audio ||
      pageObject.listener.context.state !== "running" ||
      pageObject.audio.isPlaying
    ) {
      return;
    }


    const audio = pageObject.audio;


    // Play the narration three times.

    const playAgain = () => {

      if (
        activePage !== pageObject ||
        pageObject.disposed ||
        playbackId !== pageObject.playbackId ||
        pageObject.playCount >= 3
      ) {
        return;
      }


      pageObject.playCount++;

      audio.play();

      const source = audio.source;


      // Listen for the audio ending without replacing Three.js cleanup.

      source.addEventListener("ended", () => {

        if (
          activePage !== pageObject ||
          pageObject.disposed ||
          playbackId !== pageObject.playbackId
        ) {
          return;
        }


        // Wait before playing the next repetition.

        if (pageObject.playCount < 3) {

          pageObject.replayTimer = setTimeout(() => {

            pageObject.replayTimer = null;

            playAgain();

          }, REPLAY_DELAY);

        } else {

          console.log(
            `Page ${pageObject.page.targetIndex + 1} narration completed 3 plays.`
          );
        }

      }, { once: true });
    };


    // Prepare the narration.

    audio.setBuffer(pageObject.audioBuffer);

    audio.setLoop(false);


    // Start the first playback.

    playAgain();


  } catch (error) {

    console.error(
      `Narration failed to load for Page ${pageObject.page.targetIndex + 1}:`,
      error
    );


    if (activePage === pageObject && !isExiting) {
      setStatus(getText("audioError"));
    }
  }
};


// 16. TOUCH / MOUSE CONTROLS ----------------------------------

// One finger: tap Model 5 to switch animations.
// Two fingers: zoom the model.
// Mouse wheel: zoom the model.

const setupGestures = (renderer, camera) => {

  const container = document.querySelector("#ar-container");

  const pointers = new Map();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let lastDistance = 0;


  // Apply zoom without changing the model's original scale.

  const setZoom = (pageObject, value) => {

    pageObject.zoom = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, value)
    );

    pageObject.pivot.scale.setScalar(pageObject.zoom);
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
    ) {
      return;
    }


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

    if (e.target.closest("#replay-audio")) return;


    if (activePage) {
      showReplayButton();
    }


    pointers.set(e.pointerId, {

      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false

    });


    if (pointers.size === 2) {
      lastDistance = distance();
    }
  });


  // POINTER MOVE: detect taps or zoom the active model.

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


    if (pointers.size === 2) {

      // Two fingers: pinch to zoom.

      const currentDistance = distance();

      if (lastDistance > 0) {

        setZoom(
          activePage,
          activePage.zoom * (currentDistance / lastDistance)
        );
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
      lastDistance = 0;
    }

    if (pointers.size === 0) {
      lastDistance = 0;
    }
  };


  window.addEventListener("pointerup", release);

  window.addEventListener("pointercancel", release);


  // MOUSE WHEEL: zoom on a laptop or desktop.

  container.addEventListener("wheel", (e) => {

    if (!activePage) return;

    showReplayButton();

    setZoom(
      activePage,
      activePage.zoom * (e.deltaY < 0 ? 1.1 : 0.9)
    );

  }, { passive: true });
};


// 17. RENDER LOOP ---------------------------------------------

// Update model animations and automatic rotation continuously.
// Only the currently active model rotates.

const startRenderingLoop = (renderer, scene, camera) => {

  const clock = new THREE.Clock();

  renderer.setAnimationLoop(() => {

    const delta = clock.getDelta();


    if (activePage && !activePage.disposed) {

      // Update the model's animation clips.

      activePage.mixer.update(delta);


      // Automatically rotate around the model's Blender origin.
      // The pivot rotates around the page's normal.

      activePage.pivot.rotation.z +=
        AUTO_ROTATION_SPEED * delta;

    }


    // Render the AR scene.

    renderer.render(scene, camera);
  });
};


// 18. EXIT AR -------------------------------------------------

// Stop the entire AR experience when the user exits.
// This is different from losing a tracked storybook page.

const exitAR = async () => {

  if (isExiting) return;

  isExiting = true;

  console.log("Exiting AR experience.");


  // Cancel any pending status transitions.

  clearTargetStatusTimer();


  // Stop the rendering loop.

  if (mindarThreeInstance) {
    mindarThreeInstance.renderer.setAnimationLoop(null);
  }


  // Stop the active model, narration and animations.

  stopActivePage();


  // Hide the spatial audio notification.

  if (spatialHintTimer) {

    clearTimeout(spatialHintTimer);
    spatialHintTimer = null;
  }

  if (spatialHint) {
    spatialHint.classList.remove("visible");
  }


  // Cancel any pending model loading requests.

  loadRequestId++;

  loadingTargetIndex = null;
  detectedTargetIndex = null;


  // Stop MindAR and turn off the camera.

  if (mindarThreeInstance) {

    try {

      await mindarThreeInstance.stop();

      console.log("AR camera stopped.");

    } catch (error) {

      console.error("Could not stop the AR camera:", error);
    }
  }


  // Suspend the audio context.

  if (audioListener && audioListener.context) {

    try {

      await audioListener.context.suspend();

    } catch (error) {

      console.error("Could not suspend audio:", error);
    }
  }


  // Return to the previous page.

  if (window.history.length > 1) {

    window.history.back();

  } else {

    setStatus(getText("stopped"));
  }
};


// 19. START EVERYTHING ----------------------------------------

// Initialise MindAR, prepare the scene and start the camera.

const start = async () => {

  const mindarThree = initializeMindAR();

  mindarThreeInstance = mindarThree;

  const { renderer, scene, camera } = mindarThree;


  const listener = new THREE.AudioListener();

  audioListener = listener;

  camera.add(listener);


  // Set up scene lighting.

  addLighting(scene);


  // Create all image anchors before starting the camera.

  createAnchors(mindarThree);


  // ----------------------------------------------------------
  // FIRST: PREPARE THE AR EXPERIENCE
  // ----------------------------------------------------------

  if (loadingText) {
    loadingText.textContent = getText("preparing");
  }

  if (loadingCount) {
    loadingCount.textContent = getText("preparingPages");
  }

  if (loadingProgress) {
    loadingProgress.style.width = "10%";
  }


  // ----------------------------------------------------------
  // SECOND: SET UP INTERACTIONS
  // ----------------------------------------------------------

  setupGestures(renderer, camera);


  // Resume audio after the user's first interaction.

  const resumeAudio = async (event) => {

    try {

      await listener.context.resume();


      if (activePage && !event.target.closest("#replay-audio")) {
        await playPageAudio(activePage);
      }


      document.removeEventListener("pointerdown", resumeAudio);

    } catch (error) {

      console.error("Could not resume audio:", error);
    }
  };

  document.addEventListener("pointerdown", resumeAudio);


  // Set up the Exit AR button.

  if (exitButton) {

    exitButton.addEventListener("click", exitAR);
  }


  // Set up the narration replay button.

  if (replayButton) {

    replayButton.addEventListener("click", async () => {

      if (!activePage) return;

      showReplayButton();


      try {

        await listener.context.resume();

        await playPageAudio(activePage, true);

      } catch (error) {

        console.error("Could not replay narration:", error);
      }
    });
  }


  // ----------------------------------------------------------
  // THIRD: START THE CAMERA
  // ----------------------------------------------------------

  if (loadingText) {
    loadingText.textContent = getText("startingCamera");
  }

  if (loadingCount) {
    loadingCount.textContent = getText("almostReady");
  }

  if (loadingProgress) {
    loadingProgress.style.width = "70%";
  }


  // Show the camera starting message.

  setStatus(getText("cameraStarting"));


  await mindarThree.start();


  // Hide loading screen once the camera is ready.

  if (loadingScreen) {
    loadingScreen.classList.add("hidden");
  }

  if (loadingProgress) {
    loadingProgress.style.width = "100%";
  }


  // Show the camera instruction when scanning begins.

  showCameraInstruction();


  // ----------------------------------------------------------
  // FOURTH: START RENDERING
  // ----------------------------------------------------------

  startRenderingLoop(renderer, scene, camera);


  console.log("AR experience ready.");

  console.log("Models will load when their pages are detected.");

  console.log("Active models will rotate automatically.");
};


// 20. START WHEN PAGE IS READY -------------------------------

document.addEventListener("DOMContentLoaded", () => {

  start().catch((error) => {

    console.error("AR failed to start:", error);

    setStatus(getText("failed"));


    alert(
      getText("failed") +
      " Check camera permission and make sure the page uses HTTPS or localhost."
    );
  });
});
