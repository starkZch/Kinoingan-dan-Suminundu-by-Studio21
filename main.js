import { loadGLTF, loadAudio } from "./libs/loader.js";
const THREE = window.MINDAR.IMAGE.THREE;

// 1. SETTINGS --------------------------------------------------
const LANGUAGE = window.AR_LANGUAGE || "en";
const TARGET_FILE = "./assets/targets/pages.mind";
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const TURN_SPEED = 0.01;
const AUTO_ROTATION_SPEED = 0.0;
const MODEL_ROTATION_X = Math.PI / 2;
const EYE_LEVEL_OFFSET_Y = -0.2;
const FADE_TIME = 0.3;
const VIEW_TRANSITION_SPEED = 6;
const EYE_LEVEL_MIN_ROTATION_X = -Math.PI * 7 / 8;
const EYE_LEVEL_MAX_ROTATION_X = -Math.PI / 4;
const TAP_THRESHOLD = 8;
const REPLAY_DELAY = 3000;
const REPLAY_BUTTON_DELAY = 4000;
const STATUS_FADE_TIME = 500;
// How long to wait before treating a lost target as really gone.
const LOST_GRACE_TIME = 1500;
// Anti-jitter. Movement smaller than these is ignored.
const STILL_DISTANCE = 0.01; // fraction of the image width
const STILL_ANGLE = 0.02; // radians, about 1 degree
const FOLLOW_SPEED = 8; // lower = smoother but slower to follow
// Rendering optimisation.
const MOBILE_PIXEL_RATIO = 1.25;
const DESKTOP_PIXEL_RATIO = 1.5;

// 2. LANGUAGE SETTINGS ----------------------------------------
const TEXT = {
  en: {
    pointCamera: "Point the camera at the image",
    drag: "Tap to switch view • Drag to rotate • Pinch to zoom",
    fly: "🪽 Tap to let Kondiu fly & switch view • Tap again to reset • Drag to rotate • Pinch to zoom",
    loading: (page) => `Loading Page ${page}...`,
    modelError: "The 3D model could not be loaded.",
    audioError: "The narration could not be loaded.",
    preparing: "Preparing your AR experience...",
    preparingPages: "Preparing storybook pages...",
    startingCamera: "Starting your camera...",
    almostReady: "Almost ready...",
    cameraStarting: "Starting camera...",
    stopped: "AR experience stopped. You may close this page.",
    failed: "AR could not start.",
    cameraHelp: "Check camera permission and make sure the page uses HTTPS or localhost."
  },
  bm: {
    pointCamera: "Halakan kamera ke arah imej",
    drag: "Ketik untuk tukar pandangan • Seret untuk memutar • Cubit untuk zum",
    fly: "🪽 Ketik untuk menerbangkan Kondiu • Ketik lagi untuk kembali ke pandangan asal • Seret untuk memutar • Cubit untuk zum",
    loading: (page) => `Memuatkan Halaman ${page}...`,
    modelError: "Model 3D tidak dapat dimuatkan.",
    audioError: "Narasi tidak dapat dimuatkan.",
    preparing: "Sedang menyediakan pengalaman AR anda...",
    preparingPages: "Sedang menyediakan halaman buku cerita...",
    startingCamera: "Sedang memulakan kamera anda...",
    almostReady: "Hampir selesai...",
    cameraStarting: "Sedang memulakan kamera...",
    stopped: "Pengalaman AR telah dihentikan. Anda boleh menutup halaman ini.",
    failed: "Pengalaman AR tidak dapat dimulakan.",
    cameraHelp: "Semak kebenaran kamera dan pastikan halaman menggunakan HTTPS atau localhost."
  },
  dusun: {
    pointCamera: "Tudukon no kamera id gambar",
    drag: "Titiikon do monimban kokitanan • Guyudon do popolingos • Pitanon do poposodu",
    fly: "🪽 Titiikon do popotulud di Kondiu • Titiikon kawagu do popoguli' • Guyudon do popolingos • Pitanon do poposodu",
    loading: (page) => `Momuat do bolikan ${page}...`,
    modelError: "Au milo do muaton o model 3D.",
    audioError: "Au milo do muaton o susuyan.",
    preparing: "Monodia do koundaran AR nu...",
    preparingPages: "Monodia do bolikan buuk susuyan...",
    startingCamera: "Mamarait do kamera nu...",
    almostReady: "Oruhai noh do opongoh...",
    cameraStarting: "Mamarait do kamera...",
    stopped: "Pinotingkod no o koundaran AR. Milo ko do monutup diti bolikan.",
    failed: "Au milo do pakatango o AR."
  }
};
const getText = (key, ...args) => {
  const languageText = TEXT[LANGUAGE] || TEXT.en;
  const value = languageText[key] ?? TEXT.en[key];
  return typeof value === "function" ? value(...args) : value;
};

// 3. PAGE CONFIGURATION ---------------------------------------
const PAGES = [
  { targetIndex: 0, model: "./assets/models/1.glb", audio: `./assets/audio/sound/${LANGUAGE}/1.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 1, model: "./assets/models/2.glb", audio: `./assets/audio/sound/${LANGUAGE}/2.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 2, model: "./assets/models/3.glb", audio: `./assets/audio/sound/${LANGUAGE}/3.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 3, model: "./assets/models/4.glb", audio: `./assets/audio/sound/${LANGUAGE}/4.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 4, model: "./assets/models/5.glb", audio: `./assets/audio/sound/${LANGUAGE}/5.mp3`, tapAnimation: true, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 5, model: "./assets/models/6.glb", audio: `./assets/audio/sound/${LANGUAGE}/6.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 6, model: "./assets/models/7.glb", audio: `./assets/audio/sound/${LANGUAGE}/7.mp3`, scale: 1.2, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 7, model: "./assets/models/8.glb", audio: `./assets/audio/sound/${LANGUAGE}/8.mp3`, scale: 1.2, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 8, model: "./assets/models/9.glb", audio: `./assets/audio/sound/${LANGUAGE}/9.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 9, model: "./assets/models/10.glb", audio: `./assets/audio/sound/${LANGUAGE}/10.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 10, model: "./assets/models/11.glb", audio: `./assets/audio/sound/${LANGUAGE}/11.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } },
  { targetIndex: 11, model: "./assets/models/12.glb", audio: `./assets/audio/sound/${LANGUAGE}/12.mp3`, scale: 1.0, position: { x: 0, y: 0, z: 0.02 } }
];

// 4. GLOBAL VARIABLES -----------------------------------------
const status = document.querySelector("#status");
const spatialHint = document.querySelector("#spatial-hint");
const replayButton = document.querySelector("#replay-audio");
const loadingScreen = document.querySelector("#loading-screen");
const loadingText = document.querySelector("#loading-text");
const loadingProgress = document.querySelector("#loading-progress");
const loadingCount = document.querySelector("#loading-count");
const exitButton = document.querySelector("#exit-ar");
let replayButtonTimer = null;
let spatialHintShown = false;
let spatialHintTimer = null;
let activePage = null;
let isDraggingModel = false;
let loadingTargetIndex = null;
let detectedTargetIndex = null;
let loadRequestId = 0;
let targetStatusTimer = null;
let targetLostTimer = null;
let isExiting = false;
let mindarThreeInstance = null;
let audioListener = null;
const anchors = [];

// 4.1. STATUS MESSAGE SYSTEM ----------------------------------
const setStatus = (message) => {
  if (!status) return;
  status.textContent = message;
  status.classList.remove("status-hidden");
};
const showCameraInstruction = () => {
  setStatus(getText("pointCamera"));
};
const hideCameraInstruction = () => {
  if (!status) return;
  status.classList.add("status-hidden");
};
const clearTargetStatusTimer = () => {
  if (!targetStatusTimer) return;
  clearTimeout(targetStatusTimer);
  targetStatusTimer = null;
};
const clearTargetLostTimer = () => {
  if (!targetLostTimer) return;
  clearTimeout(targetLostTimer);
  targetLostTimer = null;
};
const showPageInstruction = (page) => {
  setStatus(page.tapAnimation ? getText("fly") : getText("drag"));
};

// 4.2. SPATIAL AUDIO NOTIFICATION -----------------------------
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
    filterBeta: 0.01,
    missTolerance: 5
  });
};

// 6. LIGHTING -------------------------------------------------
const addLighting = (scene) => {
  const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
  scene.add(light);
};

// 7. LOAD THE MODEL -------------------------------------------
const loadModel = async (page) => {
  const gltf = await loadGLTF(page.model);
  const model = gltf.scene;
  model.scale.setScalar(page.scale);
  model.position.set(page.position.x, page.position.y, page.position.z);
  model.rotation.x = MODEL_ROTATION_X;
  return gltf;
};

// 8. ANIMATION SYSTEM -----------------------------------------
const setupAnimations = (gltf, model, page) => {
  const mixer = new THREE.AnimationMixer(model);
  const clips = gltf.animations;
  let currentIndex = 0;
  let currentAction = null;
  let startIndex = 0;
  const hasAnimations = clips.length > 0;

  // Tap-animation page: find Action1.
  if (page.tapAnimation) {
    const action1Index = clips.findIndex((clip) => clip.name === "Action1");
    startIndex = action1Index >= 0 ? action1Index : 0;
  }

  // Start animations when the page is activated.
  const startAnimations = () => {
    if (!hasAnimations) return;
    mixer.stopAllAction();
    if (page.tapAnimation) {
      currentIndex = startIndex;
      currentAction = mixer.clipAction(clips[currentIndex]);
      currentAction.reset().play();
    } else {
      clips.forEach((clip) => {
        mixer.clipAction(clip).reset().play();
      });
    }
  };

  // Cross-fade from the current animation to another clip.
  const fadeToClip = (index) => {
    if (!page.tapAnimation || clips.length < 2 || !currentAction || index === currentIndex) return;
    currentIndex = index;
    const nextAction = mixer.clipAction(clips[currentIndex]);
    currentAction.fadeOut(FADE_TIME);
    nextAction.reset();
    nextAction.fadeIn(FADE_TIME).play();
    currentAction = nextAction;
    console.log(`Page ${page.targetIndex + 1} animation: ${clips[currentIndex].name}`);
  };

  // First tap: play the clip after Action1.
  const playNext = () => fadeToClip((startIndex + 1) % clips.length);

  // Second tap: go back to Action1.
  const resetAnimation = () => fadeToClip(startIndex);

  // Stop all animations when the target is lost.
  const stopAnimations = () => {
    if (hasAnimations) {
      mixer.stopAllAction();
    }
    currentAction = null;
  };

  return { mixer, hasAnimations, playNext, resetAnimation, startAnimations, stopAnimations };
};

// 9. RESOURCE CLEANUP -----------------------------------------
const disposeModel = (model) => {
  if (!model) return;
  model.traverse((object) => {
    if (object.geometry) {
      object.geometry.dispose();
    }
    // Release the bone texture of animated (skinned) models.
    if (object.skeleton) {
      object.skeleton.dispose();
    }
    if (!object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      // Release textures used by the material.
      for (const key in material) {
        const value = material[key];
        if (value && value.isTexture) {
          value.dispose();
        }
      }
      material.dispose();
    });
  });
  model.removeFromParent();
};

// 10. STOP THE ACTIVE PAGE ------------------------------------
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
  clearTargetLostTimer();
  const pageObject = activePage;
  stopNarration(pageObject);
  if (replayButton) {
    replayButton.hidden = true;
    replayButton.classList.remove("idle");
  }
  if (replayButtonTimer) {
    clearTimeout(replayButtonTimer);
    replayButtonTimer = null;
  }
  pageObject.stopAnimations();
  if (pageObject.pivot) {
    pageObject.pivot.removeFromParent();
  }
  pageObject.stage.removeFromParent();
  disposeModel(pageObject.model);
  if (pageObject.audio) {
    pageObject.audio.disconnect();
    pageObject.audio.removeFromParent();
  }
  pageObject.audioBuffer = null;
  pageObject.audio = null;
  pageObject.disposed = true;
  pageObject.mixer.stopAllAction();
  pageObject.mixer.uncacheRoot(pageObject.model);
  activePage = null;
  isDraggingModel = false;
  console.log("Previous AR model removed and resources released.");
};

// 11. IMAGE ANCHORS AND MODEL ATTACHMENT ----------------------
const createAnchors = (mindarThree) => {
  PAGES.forEach((page) => {
    const anchor = mindarThree.addAnchor(page.targetIndex);
    anchors[page.targetIndex] = anchor;

    // TARGET FOUND.
    anchor.onTargetFound = () => {
      if (isExiting) return;
      console.log(`Page ${page.targetIndex + 1} detected.`);
      clearTargetLostTimer();
      detectedTargetIndex = page.targetIndex;
      if (activePage && activePage.page.targetIndex !== page.targetIndex) {
        stopActivePage();
      }
      if (activePage && activePage.page.targetIndex === page.targetIndex) {
        // Same page came back in time: just restore the instruction.
        showPageInstruction(page);
        return;
      }
      if (loadingTargetIndex === page.targetIndex) {
        setStatus(getText("loading", page.targetIndex + 1));
        return;
      }
      hideCameraInstruction();
      clearTargetStatusTimer();
      targetStatusTimer = setTimeout(() => {
        targetStatusTimer = null;
        if (!isExiting && detectedTargetIndex === page.targetIndex && (!activePage || activePage.page.targetIndex !== page.targetIndex)) {
          loadPageModel(page);
        }
      }, STATUS_FADE_TIME);
    };

    // TARGET LOST.
    anchor.onTargetLost = () => {
      console.log(`Page ${page.targetIndex + 1} lost.`);
      if (isExiting) return;
      showCameraInstruction();
      clearTargetLostTimer();
      // Wait a moment in case the tracking only flickered.
      targetLostTimer = setTimeout(() => {
        targetLostTimer = null;
        if (detectedTargetIndex === page.targetIndex) {
          detectedTargetIndex = null;
          clearTargetStatusTimer();
        }
        if (loadingTargetIndex === page.targetIndex) {
          loadRequestId++;
          loadingTargetIndex = null;
        }
        if (activePage && activePage.page.targetIndex === page.targetIndex) {
          stopActivePage();
        }
      }, LOST_GRACE_TIME);
    };
  });
};

// 12. LOAD THE DETECTED PAGE MODEL ----------------------------
const loadPageModel = async (page) => {
  const requestId = ++loadRequestId;
  loadingTargetIndex = page.targetIndex;
  setStatus(getText("loading", page.targetIndex + 1));
  console.log(`Loading Page ${page.targetIndex + 1}...`);
  try {
    const gltf = await loadModel(page);
    // Ignore outdated or cancelled loading requests.
    if (requestId !== loadRequestId || detectedTargetIndex !== page.targetIndex || isExiting) {
      disposeModel(gltf.scene);
      console.log(`Page ${page.targetIndex + 1} loading cancelled.`);
      return;
    }
    const pageObject = addModelToAnchor(page, gltf, audioListener);
    activatePage(pageObject);
  } catch (error) {
    console.error(`Failed to load Page ${page.targetIndex + 1}:`, error);
    if (detectedTargetIndex === page.targetIndex && !isExiting) {
      setStatus(getText("modelError"));
    }
  } finally {
    if (requestId === loadRequestId) {
      loadingTargetIndex = null;
    }
  }
};

// 13. MODEL ATTACHMENT ----------------------------------------
const addModelToAnchor = (page, gltf, listener) => {
  const anchor = anchors[page.targetIndex];
  const model = gltf.scene;

  // Create a pivot at the model's configured position.
  const pivot = new THREE.Group();
  pivot.position.copy(model.position);

  // Move the model to the pivot's centre.
  model.position.set(0, 0, 0);

  // The stage follows the image anchor smoothly, so the model does not shake.
  const stage = new THREE.Group();
  stage.visible = false;
  anchor.group.parent.add(stage);
  stage.add(pivot);
  pivot.add(model);

  // Initialise the model's animation system.
  const { mixer, hasAnimations, playNext, resetAnimation, startAnimations, stopAnimations } = setupAnimations(gltf, model, page);

  // Create positional narration audio.
  const audio = new THREE.PositionalAudio(listener);
  audio.setRefDistance(2000);
  audio.setLoop(false);
  anchor.group.add(audio);

  const pageObject = {
    page,
    anchor,
    stage,
    pivot,
    originalPositionY: pivot.position.y,
    targetPositionY: pivot.position.y,
    model,
    mixer,
    hasAnimations,
    audio,
    audioBuffer: null,
    audioPromise: null,
    listener,
    playNext,
    resetAnimation,
    startAnimations,
    stopAnimations,
    playCount: 0,
    replayTimer: null,
    playbackId: 0,
    zoom: 1,
    isEyeLevel: false,
    targetViewRotationX: 0,
    disposed: false
  };

  console.log(`Page ${page.targetIndex + 1} model ready.`);
  return pageObject;
};

// 14. ACTIVATE THE DETECTED PAGE ------------------------------
const activatePage = (pageObject) => {
  if (isExiting || pageObject.disposed) return;
  if (activePage && activePage !== pageObject) {
    stopActivePage();
  }
  activePage = pageObject;
  pageObject.zoom = 1;
  pageObject.isEyeLevel = false;
  pageObject.targetViewRotationX = 0;
  pageObject.pivot.rotation.set(0, 0, 0);
  pageObject.pivot.scale.setScalar(1);
  if (replayButton) {
    replayButton.hidden = false;
    showReplayButton();
  }
  showSpatialHint();
  pageObject.startAnimations();
  showPageInstruction(pageObject.page);
  playPageAudio(pageObject);
};

// 15. AUDIO SYSTEM --------------------------------------------
const playPageAudio = async (pageObject, restart = false) => {
  try {
    if (activePage !== pageObject || pageObject.disposed) return;
    if (restart) {
      stopNarration(pageObject);
    } else if (pageObject.playCount > 0 || pageObject.replayTimer || (pageObject.audio && pageObject.audio.isPlaying)) {
      return;
    }
    const playbackId = pageObject.playbackId;

    // Load narration only when the page is activated.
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

    // Check whether the page is still valid after loading.
    if (activePage !== pageObject || pageObject.disposed || playbackId !== pageObject.playbackId || !pageObject.audio || pageObject.listener.context.state !== "running" || pageObject.audio.isPlaying) {
      return;
    }

    const audio = pageObject.audio;
    const playAgain = () => {
      if (activePage !== pageObject || pageObject.disposed || playbackId !== pageObject.playbackId || pageObject.playCount >= 3) {
        return;
      }
      pageObject.playCount++;
      audio.play();
      const source = audio.source;
      source.addEventListener("ended", () => {
        if (activePage !== pageObject || pageObject.disposed || playbackId !== pageObject.playbackId) {
          return;
        }
        if (pageObject.playCount < 3) {
          pageObject.replayTimer = setTimeout(() => {
            pageObject.replayTimer = null;
            playAgain();
          }, REPLAY_DELAY);
        } else {
          console.log(`Page ${pageObject.page.targetIndex + 1} narration completed 3 plays.`);
        }
      }, { once: true });
    };
    audio.setBuffer(pageObject.audioBuffer);
    audio.setLoop(false);
    playAgain();
  } catch (error) {
    console.error(`Narration failed to load for Page ${pageObject.page.targetIndex + 1}:`, error);
    if (activePage === pageObject && !isExiting) {
      setStatus(getText("audioError"));
    }
  }
};

// 16. TOUCH / MOUSE CONTROLS ----------------------------------
const setupGestures = (renderer, camera) => {
  const container = document.querySelector("#ar-container");
  const pointers = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let lastX = 0;
  let lastY = 0;
  let lastDistance = 0;

  // Prevent the browser from interpreting touch gestures as page scrolling.
  container.style.touchAction = "none";

  // Apply zoom without changing the model's original scale.
  const setZoom = (pageObject, value) => {
    pageObject.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    pageObject.pivot.scale.setScalar(pageObject.zoom);
  };

  // Calculate the distance between two fingers.
  const distance = () => {
    const pointerValues = [...pointers.values()];
    if (pointerValues.length < 2) return 0;
    const [a, b] = pointerValues;
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  // Check whether the user tapped an active model.
  const detectModelTap = (e) => {
    // Ignore taps while the page is out of view.
    if (!activePage || !activePage.anchor.group.visible) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      return;
    }
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(activePage.model, true);
    if (hits.length > 0) {
      activePage.isEyeLevel = !activePage.isEyeLevel;
      activePage.targetViewRotationX = activePage.isEyeLevel ? -MODEL_ROTATION_X : 0;
      activePage.targetPositionY = activePage.isEyeLevel
      ? activePage.originalPositionY + EYE_LEVEL_OFFSET_Y
      : activePage.originalPositionY;
      if (activePage.isEyeLevel) {
        activePage.playNext();
      } else {
        activePage.resetAnimation();
      }
      console.log(activePage.isEyeLevel ? "Eye-level view activated." : "Top view restored.");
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
      // A tap that only unlocks the sound should not switch the view.
      moved: Boolean(activePage) && audioListener.context.state !== "running"
    });
    // Capture the pointer so dragging continues outside the canvas.
    try {
      container.setPointerCapture(e.pointerId);
    } catch (error) {
      console.warn("Pointer capture unavailable:", error);
    }
    // One finger: pause automatic rotation while the user holds the model.
      if (pointers.size === 1) {
      lastX = e.clientX;
      lastY = e.clientY;
      isDraggingModel = true;
    }
    // Two fingers: switch from rotation to pinch zoom.
    if (pointers.size === 2) {
      isDraggingModel = false;
      lastDistance = distance();
      // A pinch is never a tap.
      pointers.forEach((value) => {
        value.moved = true;
      });
    }
  });

    // POINTER MOVE: rotate or zoom the active model.
  window.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    const currentPointer = pointers.get(e.pointerId);
    const movedDistance = Math.hypot(e.clientX - currentPointer.startX, e.clientY - currentPointer.startY);
    pointers.set(e.pointerId, {
      ...currentPointer,
      x: e.clientX,
      y: e.clientY,
      moved: currentPointer.moved || movedDistance > TAP_THRESHOLD
    });
    if (!activePage) return;
    if (pointers.size === 1) {
      // One finger: rotate horizontally and vertically.
      const deltaX = e.clientX - lastX;
      const deltaY = e.clientY - lastY;

      // Horizontal drag: rotate the model.
      activePage.pivot.rotation.z += deltaX * TURN_SPEED;

      // Vertical drag: adjust the eye-level viewing angle.
      if (activePage.isEyeLevel) {
        activePage.targetViewRotationX = Math.min(
          EYE_LEVEL_MAX_ROTATION_X,
          Math.max(
            EYE_LEVEL_MIN_ROTATION_X,
            activePage.targetViewRotationX + deltaY * TURN_SPEED
          )
        );
      }

      lastX = e.clientX;
      lastY = e.clientY;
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
    if (e.type === "pointerup" && pointers.size === 1 && !currentPointer.moved) {
      detectModelTap(e);
    }
    pointers.delete(e.pointerId);

    // If one finger remains after pinching, allow rotation again.
        if (pointers.size === 1) {
      lastX = [...pointers.values()][0].x;
      lastY = [...pointers.values()][0].y;
      lastDistance = 0;
      isDraggingModel = true;
    }
    // Release all fingers: resume automatic rotation from the current angle.
    if (pointers.size === 0) {
      lastX = 0;
      lastDistance = 0;
      isDraggingModel = false;
    }

    // Release pointer capture safely.
    try {
      if (container.hasPointerCapture(e.pointerId)) {
        container.releasePointerCapture(e.pointerId);
      }
    } catch (error) {
      console.warn("Pointer release unavailable:", error);
    }
  };

  container.addEventListener("pointerup", release);
  container.addEventListener("pointercancel", release);
  container.addEventListener("lostpointercapture", release);

  // MOUSE WHEEL: zoom the active model.
  container.addEventListener("wheel", (e) => {
    if (!activePage) return;
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(activePage, activePage.zoom * zoomFactor);
    showReplayButton();
  }, { passive: false });
};

// 17. RENDER LOOP ---------------------------------------------
const targetPosition = new THREE.Vector3();
const targetQuaternion = new THREE.Quaternion();
const targetScale = new THREE.Vector3();
const stabilizeModel = ({ anchor, stage }, delta) => {
  if (!anchor.group.visible) {
    stage.visible = false;
    return;
  }
  anchor.group.matrix.decompose(targetPosition, targetQuaternion, targetScale);
  // Jump straight into place when the page first appears.
  if (!stage.visible) {
    stage.position.copy(targetPosition);
    stage.quaternion.copy(targetQuaternion);
    stage.scale.copy(targetScale);
    stage.visible = true;
    return;
  }
  const amount = Math.min(1, delta * FOLLOW_SPEED);
  if (stage.position.distanceTo(targetPosition) > targetScale.x * STILL_DISTANCE) {
    stage.position.lerp(targetPosition, amount);
  }
  if (stage.quaternion.angleTo(targetQuaternion) > STILL_ANGLE) {
    stage.quaternion.slerp(targetQuaternion, amount);
  }
};

const startRenderingLoop = (renderer, scene, camera) => {
  const clock = new THREE.Clock();
  let previousTime = 0;

  renderer.setAnimationLoop(() => {
    const currentTime = clock.getElapsedTime();
    const delta = Math.min(currentTime - previousTime, 0.05);
    previousTime = currentTime;

    if (activePage && !activePage.disposed) {
      stabilizeModel(activePage, delta);

      // Update only models that contain animation clips.
      if (activePage.hasAnimations) {
        activePage.mixer.update(delta);
      }

      // Smoothly transition between top and eye-level views.
      const targetRotation = activePage.targetViewRotationX;

      activePage.pivot.rotation.x += (targetRotation - activePage.pivot.rotation.x) * Math.min(1, delta * VIEW_TRANSITION_SPEED);

      activePage.pivot.position.y += (activePage.targetPositionY - activePage.pivot.position.y) * Math.min(1, delta * VIEW_TRANSITION_SPEED);

      // Automatically rotate only when the user is not dragging.
      if (!isDraggingModel) {
        activePage.pivot.rotation.z += AUTO_ROTATION_SPEED * delta;
      }
    }

    // Render the AR scene.
    renderer.render(scene, camera);
  });
};

// 18. EXIT AR -------------------------------------------------
const exitAR = async () => {
  if (isExiting) return;
  isExiting = true;
  console.log("Exiting AR experience.");
  clearTargetStatusTimer();
  clearTargetLostTimer();
  if (mindarThreeInstance) {
    mindarThreeInstance.renderer.setAnimationLoop(null);
  }
  stopActivePage();
  if (spatialHintTimer) {
    clearTimeout(spatialHintTimer);
    spatialHintTimer = null;
  }
  if (spatialHint) {
    spatialHint.classList.remove("visible");
  }
  loadRequestId++;
  loadingTargetIndex = null;
  detectedTargetIndex = null;
  if (mindarThreeInstance) {
    try {
      await mindarThreeInstance.stop();
      console.log("AR camera stopped.");
    } catch (error) {
      console.error("Could not stop the AR camera:", error);
    }
  }
  if (audioListener && audioListener.context) {
    try {
      await audioListener.context.suspend();
    } catch (error) {
      console.error("Could not suspend audio:", error);
    }
  }
  if (window.history.length > 1) {
    window.history.back();
  } else {
    setStatus(getText("stopped"));
  }
};

// 19. START EVERYTHING ----------------------------------------
const start = async () => {
  const mindarThree = initializeMindAR();
  mindarThreeInstance = mindarThree;
  const { renderer, scene, camera } = mindarThree;

  // Optimise rendering resolution for the current device.
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
  const maxPixelRatio = isMobileDevice ? MOBILE_PIXEL_RATIO : DESKTOP_PIXEL_RATIO;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  console.log("Rendering pixel ratio:", pixelRatio);

  // Set up the audio listener.
  const listener = new THREE.AudioListener();
  audioListener = listener;
  camera.add(listener);

  // Set up scene lighting.
  addLighting(scene);

  // Create all image anchors before starting the camera.
  createAnchors(mindarThree);

  // FIRST: PREPARE THE AR EXPERIENCE.
  if (loadingText) {
    loadingText.textContent = getText("preparing");
  }
  if (loadingCount) {
    loadingCount.textContent = getText("preparingPages");
  }
  if (loadingProgress) {
    loadingProgress.style.width = "10%";
  }

  // Give the first loading message time to appear on screen.
  await new Promise((resolve) => setTimeout(resolve, STATUS_FADE_TIME));

  // SECOND: SET UP INTERACTIONS.
  setupGestures(renderer, camera);

  // Resume audio after the user's first interaction.
  const resumeAudio = async (event) => {
    try {
      await listener.context.resume();
      if (activePage && !event.target.closest("#replay-audio")) {
        await playPageAudio(activePage);
      }
      document.removeEventListener("pointerup", resumeAudio);
    } catch (error) {
      console.error("Could not resume audio:", error);
    }
  };
  // "pointerup" counts as a user gesture on touch screens.
  document.addEventListener("pointerup", resumeAudio);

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

  // THIRD: START THE CAMERA.
  if (loadingText) {
    loadingText.textContent = getText("startingCamera");
  }
  if (loadingCount) {
    loadingCount.textContent = getText("almostReady");
  }
  if (loadingProgress) {
    loadingProgress.style.width = "70%";
  }
  setStatus(getText("cameraStarting"));
  await mindarThree.start();

  // Hide loading screen once the camera is ready.
  if (loadingScreen) {
    loadingScreen.classList.add("hidden");
  }
  if (loadingProgress) {
    loadingProgress.style.width = "100%";
  }
  showCameraInstruction();

  // FOURTH: START RENDERING.
  startRenderingLoop(renderer, scene, camera);
  console.log("AR experience ready.");
  console.log("Models will load when their pages are detected.");
  console.log("Drag controls are enabled.");
};

// 20. START WHEN PAGE IS READY -------------------------------
document.addEventListener("DOMContentLoaded", () => {
  start().catch((error) => {
    console.error("AR failed to start:", error);
    setStatus(getText("failed"));
    alert(`${getText("failed")} ${getText("cameraHelp")}`);
  });
});
