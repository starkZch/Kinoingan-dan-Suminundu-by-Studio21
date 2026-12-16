/* 1. IMPORTS */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

/* 2. CONFIGURATION */
const TOTAL_MODELS = 12;
const AVAILABLE_MODELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const AVAILABLE_LANGUAGES = ["en", "bm", "dusun"];

// Desktop viewer
const MODEL_SIZE = 3;

// Real-world AR size (metres)
const AR_MODEL_SIZE = 0.5;

// AR touch interaction
const AR_ROTATION_SPEED = 0.01;
const AR_MIN_SCALE = 0.5;
const AR_MAX_SCALE = 2.0;
const AR_TAP_THRESHOLD = 8;

// Desktop model positioning
const MODEL_OFFSETS = {
    1: { x: 0.15, y: -0.95, z: 0.00 },
    2: { x: 0.15, y: -0.95, z: 0.00 },
    3: { x: 0.15, y: -0.95, z: 0.00 },
    4: { x: 0.15, y: -0.95, z: 0.00 },
    5: { x: 0.15, y: -0.95, z: 0.00 },
    6: { x: -0.05, y: -0.98, z: 0.00 },
    7: { x: -0.05, y: -0.98, z: 0.00 },
    8: { x: -0.05, y: -0.98, z: 0.00 },
    9: { x: -0.05, y: -0.98, z: 0.00 },
    10: { x: 0.10, y: -0.98, z: 0.00 },
    11: { x: -0.12, y: -0.98, z: 0.00 },
    12: { x: -0.12, y: -0.98, z: 0.00 }
};

const CIRCLE_RADIUS = 45;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

/* 3. VIEWER STATE */
let currentModel = 1;
let currentLanguage = "en";
let currentModelObject = null;
let currentMixer = null;
let currentModelDimension = 1;
let isMuted = false;
let isNarrationPlaying = false;
let loadRequestNumber = 0;
let audioRequestNumber = 0;
let progressAnimationFrame = null;
let narrationPausedByUser = false;

/* 4. CAMERA AND AR STATE */
let cameraStream = null;
let cameraIsOn = false;
let isStartingExperience = false;
let currentFacingMode = "environment";
let videoDevices = [];
let activeDeviceId = null;

let arSession = null;
let hitTestSource = null;
let placementAnchor = null;
let isCreatingAnchor = false;
let anchorRequestID = 0;
let isRepositioning = false;

const anchorMatrix = new THREE.Matrix4();
const anchorScale = new THREE.Vector3();

let viewerSpace = null;
let localReferenceSpace = null;
let isARActive = false;
let hasPlacedModel = false;
let hasDetectedSurface = false;

/* 5. HTML ELEMENTS */
const container = document.getElementById("model-container");
const loadingMessage = document.getElementById("loading-message");
const currentModelNumber = document.getElementById("current-model-number");
const totalModelNumber = document.getElementById("total-model-number");
const modelButtons = document.querySelectorAll(".model-button");
const languageSelect = document.getElementById("language-select");
const soundToggle = document.getElementById("sound-toggle");
const narrationToggle = document.getElementById("narration-toggle");
const narrationAudio = document.getElementById("narration-audio");
const narrationStatus = document.getElementById("narration-status");
const previousButton = document.getElementById("previous-model");
const nextButton = document.getElementById("next-model");
const progressRing = document.querySelector(".progress-ring-fill");
const currentTimeDisplay = document.getElementById("current-time");
const totalDurationDisplay = document.getElementById("total-duration");
const playIcon = document.getElementById("play-icon");

// Camera elements
const cameraFeed = document.getElementById("camera-feed");
const cameraToggle = document.getElementById("camera-toggle");
const cameraHint = document.getElementById("camera-hint");
const cameraMessage = document.getElementById("camera-message");
const placementMessage = document.getElementById("placement-message");

/* 6. CHECK REQUIRED ELEMENTS */
const requiredElements = [
    container,
    loadingMessage,
    languageSelect,
    soundToggle,
    narrationToggle,
    narrationAudio,
    narrationStatus,
    previousButton,
    nextButton,
    progressRing,
    currentTimeDisplay,
    totalDurationDisplay,
    playIcon,
    cameraFeed,
    cameraToggle,
    cameraMessage
];

if (requiredElements.some(element => !element)) {
    throw new Error("A required HTML element is missing. Check your HTML IDs.");
}

/* 7. MODEL BUTTON AVAILABILITY */
modelButtons.forEach(button => {
    const modelID = Number(button.dataset.model);
    button.disabled = !AVAILABLE_MODELS.includes(modelID);
});

/* 8. THREE.JS SCENE */
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.01,
    1000
);

camera.position.set(0, 0.3, 4.5);

// Renderer
const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: true,
    powerPreference: "low-power"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = false;
renderer.xr.enabled = true;

// Canvas layout
renderer.domElement.style.position = "absolute";
renderer.domElement.style.inset = "0";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.zIndex = "1";
renderer.domElement.style.touchAction = "none";

container.appendChild(renderer.domElement);

/* 9. WEBCAM VIDEO LAYOUT */
cameraFeed.style.position = "absolute";
cameraFeed.style.inset = "0";
cameraFeed.style.width = "100%";
cameraFeed.style.height = "100%";
cameraFeed.style.objectFit = "cover";
cameraFeed.style.zIndex = "0";
cameraFeed.style.display = "none";
cameraFeed.autoplay = true;
cameraFeed.muted = true;
cameraFeed.playsInline = true;

/* 10. ORBIT CONTROLS */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableRotate = true;
controls.enableZoom = true;
controls.minDistance = 0.5;
controls.maxDistance = 15;
controls.enablePan = false;
controls.target.set(0, 0, 0);
controls.update();

/* 11. LIGHTING */
scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(5, 8, 5);
scene.add(directionalLight);

scene.add(new THREE.HemisphereLight(0xf4ead8, 0x765b43, 1));

/* 12. AR PLACEMENT GROUP */

// Receives the real-world position and rotation from the WebXR anchor.
const arAnchorGroup = new THREE.Group();
scene.add(arAnchorGroup);

// Handles user-controlled model rotation and scaling.
const placementGroup = new THREE.Group();
placementGroup.visible = false;
arAnchorGroup.add(placementGroup);

/* 12.1. AR TOUCH CONTROLS */
const arPointers = new Map();
let lastARPinchDistance = 0;
let suppressARSelectUntil = 0;

// Remove the current real-world anchor.
function removePlacementAnchor() {
    // Invalidate any anchor creation request still in progress.
    anchorRequestID++;

    if (placementAnchor) {
        try {
            placementAnchor.delete();
        } catch (error) {
            console.warn("Could not remove AR anchor:", error);
        }

        placementAnchor = null;
    }

    isCreatingAnchor = false;
}

// Reset the AR model's position, rotation and scale.
function resetARModelTransform() {
    arAnchorGroup.position.set(0, 0, 0);
    arAnchorGroup.quaternion.identity();
    arAnchorGroup.scale.setScalar(1);

    placementGroup.rotation.set(0, 0, 0);
    placementGroup.scale.setScalar(1);

    arPointers.clear();
    lastARPinchDistance = 0;
    suppressARSelectUntil = 0;
}

// Calculate the distance between two fingers.
function getARPinchDistance() {
    const pointers = Array.from(arPointers.values());

    if (pointers.length < 2) return 0;

    const deltaX = pointers[1].x - pointers[0].x;
    const deltaY = pointers[1].y - pointers[0].y;

    return Math.hypot(deltaX, deltaY);
}

/* 12.2. AR TOUCH EVENT LISTENERS */

// Start tracking a touch.
renderer.domElement.addEventListener("pointerdown", event => {
    if (!isARActive || !hasPlacedModel) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (arPointers.size >= 2) return;

    event.preventDefault();
    renderer.domElement.setPointerCapture(event.pointerId);

    arPointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        moved: false
    });

    if (arPointers.size === 2) {
        // A pinch is never a tap.
        arPointers.forEach(pointer => {
            pointer.moved = true;
        });
        lastARPinchDistance = getARPinchDistance();
    }
});

// Rotate or scale the placed model.
renderer.domElement.addEventListener("pointermove", event => {
    if (!isARActive || !hasPlacedModel) return;
    if (!arPointers.has(event.pointerId)) return;

    event.preventDefault();

    const previousPointer = arPointers.get(event.pointerId);
    const deltaX = event.clientX - previousPointer.x;

    // Measure from where the finger started, so slow drags count too.
    const totalDistance = Math.hypot(
        event.clientX - previousPointer.startX,
        event.clientY - previousPointer.startY
    );

    arPointers.set(event.pointerId, {
        ...previousPointer,
        x: event.clientX,
        y: event.clientY,
        moved: previousPointer.moved || totalDistance > AR_TAP_THRESHOLD
    });

    // One finger: rotate the model.
    if (arPointers.size === 1) {
        placementGroup.rotateY(deltaX * AR_ROTATION_SPEED);
    }

    // Two fingers: scale the model.
    if (arPointers.size === 2) {
        const currentDistance = getARPinchDistance();

        if (lastARPinchDistance > 0 && currentDistance > 0) {
            const scaleFactor = currentDistance / lastARPinchDistance;

            const newScale = THREE.MathUtils.clamp(
                placementGroup.scale.x * scaleFactor,
                AR_MIN_SCALE,
                AR_MAX_SCALE
            );

            placementGroup.scale.setScalar(newScale);
        }

        lastARPinchDistance = currentDistance;
    }
});

// Stop tracking released fingers.
function endARTouch(event) {
    if (!arPointers.has(event.pointerId)) return;

    // Ignore the "select" that can follow a drag or pinch.
    if (arPointers.get(event.pointerId).moved) {
        suppressARSelectUntil = performance.now() + 350;
    }

    arPointers.delete(event.pointerId);

    lastARPinchDistance = arPointers.size === 2
        ? getARPinchDistance()
        : 0;
}

renderer.domElement.addEventListener("pointerup", endARTouch);
renderer.domElement.addEventListener("pointercancel", endARTouch);
renderer.domElement.addEventListener("lostpointercapture", endARTouch);

/* 13. AR RETICLE */
const reticleGeometry = new THREE.RingGeometry(0.17, 0.22, 64);
reticleGeometry.rotateX(-Math.PI / 2);

const reticleMaterial = new THREE.MeshBasicMaterial({
    color: 0xd9b46a,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    opacity: 0
});

const reticle = new THREE.Mesh(reticleGeometry, reticleMaterial);
reticle.matrixAutoUpdate = false;
reticle.renderOrder = 999;
reticle.visible = false;
scene.add(reticle);

/* 13.1. RETICLE FADE */
let targetReticleOpacity = 0;
const RETICLE_SHOW_DISTANCE = 0.35;
const RETICLE_HIDE_DISTANCE = 0.22;
let isReticleRepositioning = false;

const detectedSurfacePosition = new THREE.Vector3();

function showReticle() {
    reticle.visible = true;
    targetReticleOpacity = 0.75;
}

function hideReticle() {
    targetReticleOpacity = 0;
}

function resetReticle() {
    targetReticleOpacity = 0;
    reticleMaterial.opacity = 0;
    reticle.visible = false;
    isReticleRepositioning = false;
}

// Placement message fade settings.
let placementFadeTimeout = null;
let currentPlacementText = "";

function updatePlacementMessage(message, fade = false) {
    if (!placementMessage || currentPlacementText === message) return;

    currentPlacementText = message;
    clearTimeout(placementFadeTimeout);

    placementMessage.hidden = false;
    placementMessage.textContent = message;
    placementMessage.style.transition = "opacity 1.2s ease";
    placementMessage.style.opacity = "1";

    if (fade) {
        placementFadeTimeout = setTimeout(() => {
            placementMessage.style.opacity = "0.35";
        }, 2500);
    }
}

function resetPlacementMessage(message) {
    if (!placementMessage) return;

    clearTimeout(placementFadeTimeout);
    currentPlacementText = "";
    placementMessage.style.opacity = "1";

    updatePlacementMessage(message);
}

/* 14. GLTF LOADER */
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
dracoLoader.setDecoderConfig({ type: "js" });

const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

/* 15. MODEL SELECTION */
function updateModelSelection() {
    currentModelNumber.textContent = String(currentModel).padStart(2, "0");
    totalModelNumber.textContent = String(TOTAL_MODELS).padStart(2, "0");

    modelButtons.forEach(button => {
        const buttonModel = Number(button.dataset.model);

        button.classList.toggle(
            "active",
            buttonModel === currentModel
        );
    });
}

/* 16. RESET DESKTOP CAMERA */
function resetCamera() {
    camera.position.set(0, 0.3, 4.5);
    controls.target.set(0, 0, 0);
    controls.update();
}

/* 17. DISPOSE MODEL RESOURCES */
function disposeModelScene(model) {
    const disposedTextures = new Set();
    const disposedMaterials = new Set();
    const disposedGeometries = new Set();
    const disposedSkeletons = new Set();

    model.traverse(object => {
        if (!object.isMesh) return;

        if (
            object.geometry &&
            !disposedGeometries.has(object.geometry)
        ) {
            disposedGeometries.add(object.geometry);
            object.geometry.dispose();
        }

        if (
            object.skeleton &&
            !disposedSkeletons.has(object.skeleton)
        ) {
            disposedSkeletons.add(object.skeleton);
            object.skeleton.dispose();
        }

        const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

        materials.forEach(material => {
            if (!material || disposedMaterials.has(material)) return;

            disposedMaterials.add(material);

            Object.values(material).forEach(value => {
                if (
                    value &&
                    value.isTexture &&
                    !disposedTextures.has(value)
                ) {
                    disposedTextures.add(value);
                    value.dispose();
                }
            });

            material.dispose();
        });
    });
}

/* 18. REMOVE CURRENT MODEL */
function removeCurrentModel() {
    if (currentMixer) {
        currentMixer.stopAllAction();
        currentMixer.uncacheRoot(currentMixer.getRoot());
        currentMixer = null;
    }

    if (currentModelObject) {
        scene.remove(currentModelObject);
        placementGroup.remove(currentModelObject);
        disposeModelScene(currentModelObject);
        currentModelObject = null;
    }
}

/* 19. CENTER AND SCALE MODEL */
function positionModel(model) {
    model.updateMatrixWorld(true);

    const boundingBox = new THREE.Box3().setFromObject(model);
    const center = boundingBox.getCenter(new THREE.Vector3());
    const size = boundingBox.getSize(new THREE.Vector3());

    currentModelDimension = Math.max(size.x, size.y, size.z);

    if (!Number.isFinite(currentModelDimension) || currentModelDimension <= 0) {
        currentModelDimension = 1;
    }

    const wrapper = new THREE.Group();
    wrapper.add(model);

    // Center horizontally.
    model.position.x -= center.x;
    model.position.z -= center.z;

    // Put the bottom at ground level.
    model.position.y -= boundingBox.min.y;
    model.updateMatrixWorld(true);

    const targetSize = isARActive ? AR_MODEL_SIZE : MODEL_SIZE;
    wrapper.scale.setScalar(targetSize / currentModelDimension);
    wrapper.position.set(0, 0, 0);

    return wrapper;
}

/* 20. AUDIO PROGRESS RESET */
function resetAudioProgress() {
    cancelAnimationFrame(progressAnimationFrame);
    progressAnimationFrame = null;

    progressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;
    progressRing.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;

    currentTimeDisplay.textContent = "0:00";
    totalDurationDisplay.textContent = "0:00";
}

/* 21. UPDATE PLAY BUTTON */
function updatePlayButton() {
    playIcon.textContent = isNarrationPlaying ? "Ⅱ" : "▶";

    narrationToggle.setAttribute(
        "aria-label",
        isNarrationPlaying ? "Pause narration" : "Play narration"
    );
}

/* 22. UPDATE NARRATION SOURCE */
function updateNarration() {
    const requestID = ++audioRequestNumber;
    narrationPausedByUser = false;
    const audioPath = `assets/audio/sound/${currentLanguage}/${currentModel}.mp3`;

    narrationAudio.pause();
    narrationAudio.removeAttribute("src");
    narrationAudio.load();

    narrationAudio.src = audioPath;
    narrationAudio.load();

    isNarrationPlaying = false;
    updatePlayButton();
    resetAudioProgress();

    narrationStatus.textContent = "Preparing narration...";
    console.log("Loading narration:", audioPath);

    return requestID;
}

/* 23. PLAY NARRATION */
async function autoPlayNarration(audioID = audioRequestNumber) {
    if (audioID !== audioRequestNumber) return;

    try {
        await narrationAudio.play();

        if (audioID !== audioRequestNumber) return;

        isNarrationPlaying = true;
        narrationStatus.textContent = "Narration is playing.";
    } catch (error) {
        if (audioID !== audioRequestNumber) return;

        console.warn("Narration playback failed:", error);
        isNarrationPlaying = false;

        narrationStatus.textContent = error.name === "NotAllowedError"
            ? "Press play to hear the narration."
            : "Unable to play the narration. Check the audio file.";
    }

    if (audioID === audioRequestNumber) {
        updatePlayButton();
    }
}

/* 24. LOAD 3D MODEL */
async function loadModel(modelNumberValue) {
    if (!AVAILABLE_MODELS.includes(modelNumberValue)) {
        console.warn(`Model ${modelNumberValue} is unavailable.`);
        return;
    }

    currentModel = modelNumberValue;
    const requestID = ++loadRequestNumber;

    updateModelSelection();
    removeCurrentModel();

    // Reset AR placement when changing models.
    if (isARActive) {
        removePlacementAnchor();

        hasPlacedModel = false;
        hasDetectedSurface = false;
        isRepositioning = false;

        placementGroup.visible = false;

        resetARModelTransform();
        resetReticle();

        resetPlacementMessage(
            "Loading new model... Scan for a surface to place it."
        );
    }

    // Update narration.
    narrationAudio.pause();
    narrationAudio.currentTime = 0;

    const audioID = updateNarration();
    autoPlayNarration(audioID);

    if (!isARActive) {
        resetCamera();
    }

    loadingMessage.hidden = false;
    loadingMessage.style.display = "block";
    loadingMessage.textContent = `Loading Model ${String(currentModel).padStart(2, "0")}...`;

    const modelPath = `assets/models/${currentModel}.glb`;
    console.log("Loading model:", modelPath);

    try {
        const gltf = await loader.loadAsync(modelPath);

        // Prevent outdated models from replacing newer ones.
        if (requestID !== loadRequestNumber) {
            disposeModelScene(gltf.scene);
            return;
        }

        const model = gltf.scene;
        const wrapper = positionModel(model);

        currentModelObject = wrapper;

        // Attach the model to the correct group.
        if (isARActive) {
            wrapper.scale.setScalar(AR_MODEL_SIZE / currentModelDimension);
            placementGroup.add(wrapper);
            placementGroup.visible = hasPlacedModel;
        } else {
            const offset = MODEL_OFFSETS[currentModel] || {
                x: 0,
                y: -0.35,
                z: 0
            };

            wrapper.position.set(offset.x, offset.y, offset.z);
            scene.add(wrapper);
        }

        // Load GLB animations.
        if (gltf.animations && gltf.animations.length > 0) {
            currentMixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach(clip => {
                const action = currentMixer.clipAction(clip);

                // Adjust Model 05 animation duration.
                if (currentModel === 5 && clip.duration > 0) {
                    action.timeScale = clip.duration / 6.5;
                }

                action.reset();
                action.play();
            });
        }

        wrapper.updateMatrixWorld(true);

        loadingMessage.hidden = true;
        loadingMessage.style.display = "none";

        console.log(`Model ${currentModel} loaded successfully.`);

        if (isARActive && !hasPlacedModel) {
            resetPlacementMessage("Model ready! Scan for a surface to place it.");
        }
    } catch (error) {
        if (requestID !== loadRequestNumber) return;

        console.error(`Failed to load ${modelPath}:`, error);

        loadingMessage.hidden = false;
        loadingMessage.style.display = "block";
        loadingMessage.textContent = "Unable to load this 3D model.";

        narrationStatus.textContent =
            `Could not load Model ${currentModel}. Check the model file path.`;
    }
}

/* 25. FORMAT AUDIO TIME */
function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

/* 26. AUDIO PROGRESS */
function updateAudioProgress() {
    const duration = narrationAudio.duration;
    const currentTime = narrationAudio.currentTime;

    if (!Number.isFinite(duration) || duration <= 0) return;

    const progress = Math.min(currentTime / duration, 1);
    const offset = CIRCLE_CIRCUMFERENCE * (1 - progress);

    progressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;
    progressRing.style.strokeDashoffset = offset;

    currentTimeDisplay.textContent = formatTime(currentTime);
    totalDurationDisplay.textContent = formatTime(duration);
}

function animateAudioProgress() {
    updateAudioProgress();

    if (!narrationAudio.paused && !narrationAudio.ended) {
        progressAnimationFrame = requestAnimationFrame(animateAudioProgress);
    } else {
        progressAnimationFrame = null;
    }
}

function startProgressAnimation() {
    cancelAnimationFrame(progressAnimationFrame);
    animateAudioProgress();
}

function stopProgressAnimation() {
    cancelAnimationFrame(progressAnimationFrame);
    progressAnimationFrame = null;
    updateAudioProgress();
}

/* 27. AUDIO EVENT LISTENERS */
narrationAudio.addEventListener("loadedmetadata", () => {
    totalDurationDisplay.textContent = formatTime(narrationAudio.duration);
    updateAudioProgress();
});

narrationAudio.addEventListener("play", () => {
    isNarrationPlaying = true;
    updatePlayButton();
    startProgressAnimation();
});

narrationAudio.addEventListener("pause", () => {
    isNarrationPlaying = false;
    updatePlayButton();
    stopProgressAnimation();
});

narrationAudio.addEventListener("ended", () => {
    isNarrationPlaying = false;
    updatePlayButton();
    stopProgressAnimation();
    narrationStatus.textContent = "Narration completed.";
});

narrationAudio.addEventListener("error", () => {
    isNarrationPlaying = false;
    updatePlayButton();
    stopProgressAnimation();

    console.error("Audio file failed:", narrationAudio.currentSrc);

    narrationStatus.textContent =
        `Audio unavailable for Model ${currentModel} (${currentLanguage.toUpperCase()}).`;
});

narrationAudio.addEventListener("timeupdate", updateAudioProgress);

/* 28. PLAY / PAUSE BUTTON */
narrationToggle.addEventListener("click", async () => {
    if (narrationAudio.paused) {
        narrationPausedByUser = false;
        await autoPlayNarration();
    } else {
        narrationAudio.pause();
        narrationPausedByUser = true;
        narrationStatus.textContent = "Narration paused.";
    }
});

/* 29. LANGUAGE SELECTION */
languageSelect.addEventListener("change", () => {
    const selectedLanguage = languageSelect.value;

    if (!AVAILABLE_LANGUAGES.includes(selectedLanguage)) return;

    currentLanguage = selectedLanguage;

    narrationAudio.pause();
    narrationAudio.currentTime = 0;

    const audioID = updateNarration();
    autoPlayNarration(audioID);
});

/* 30. MUTE / UNMUTE */
soundToggle.addEventListener("click", () => {
    isMuted = !isMuted;
    narrationAudio.muted = isMuted;

    soundToggle.textContent = isMuted ? "🔇" : "🔊";
    soundToggle.title = isMuted ? "Unmute narration" : "Mute narration";

    soundToggle.setAttribute(
        "aria-label",
        isMuted ? "Unmute narration" : "Mute narration"
    );
});

/* 31. MODEL BUTTONS */
modelButtons.forEach(button => {
    button.addEventListener("click", () => {
        if (button.disabled) return;

        const selectedModel = Number(button.dataset.model);
        loadModel(selectedModel);
    });
});

/* 32. PREVIOUS / NEXT MODEL */
function changeModel(direction) {
    const currentIndex = AVAILABLE_MODELS.indexOf(currentModel);

    const nextIndex = (
        currentIndex + direction + AVAILABLE_MODELS.length
    ) % AVAILABLE_MODELS.length;

    loadModel(AVAILABLE_MODELS[nextIndex]);
}

previousButton.addEventListener("click", () => changeModel(-1));
nextButton.addEventListener("click", () => changeModel(1));

/* 33. CAMERA VIDEO HELPERS */
function stopCameraTracks() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    cameraFeed.pause();
    cameraFeed.srcObject = null;
    cameraFeed.style.display = "none";
}

async function refreshVideoDevices() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();

        videoDevices = devices.filter(device => device.kind === "videoinput");

        console.log(
            "Available cameras:",
            videoDevices.map(device => device.label)
        );
    } catch (error) {
        console.warn("Could not enumerate cameras:", error);
        videoDevices = [];
    }
}

/* 34. START WEBCAM FALLBACK */
async function startFallbackCamera(deviceId = null) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        cameraMessage.textContent = "Camera access requires HTTPS or localhost.";
        return;
    }

    stopCameraTracks();
    cameraIsOn = false;
    cameraMessage.textContent = "Starting camera...";

    try {
        const videoConstraints = deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: { ideal: currentFacingMode } };

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false
        });

        cameraFeed.srcObject = cameraStream;
        await cameraFeed.play();

        cameraIsOn = true;

        const track = cameraStream.getVideoTracks()[0];
        const settings = track.getSettings();

        activeDeviceId = settings.deviceId || null;
        cameraFeed.style.display = "block";

        await refreshVideoDevices();

        cameraToggle.textContent = "📷";
        cameraToggle.title = "Stop camera";

        cameraToggle.setAttribute("aria-label", "Stop camera");

        cameraMessage.textContent =
            "Webcam overlay mode. Real-world surface tracking is unavailable.";

        resetPlacementMessage(
            "Your 3D model is displayed over the camera feed. Surface anchoring is unavailable in this mode."
        );

        console.log("Webcam fallback started:", settings);
    } catch (error) {
        console.error("Webcam fallback failed:", error);

        stopCameraTracks();
        cameraIsOn = false;
        activeDeviceId = null;

        if (error.name === "NotAllowedError") {
            cameraMessage.textContent = "Camera permission denied. Allow camera access.";
        } else if (error.name === "NotFoundError") {
            cameraMessage.textContent = "No camera was found.";
        } else if (error.name === "NotReadableError") {
            cameraMessage.textContent =
                "Camera is already being used by another application.";
        } else {
            cameraMessage.textContent = "Unable to access camera.";
        }
    }
}

/* 35. STOP WEBCAM */
function stopFallbackCamera() {
    stopCameraTracks();

    cameraIsOn = false;
    activeDeviceId = null;

    cameraToggle.textContent = "📷";
    cameraToggle.title = "Start camera";

    cameraToggle.setAttribute("aria-label", "Start camera");

    cameraMessage.textContent = "Camera is currently off.";

    if (placementMessage) {
        clearTimeout(placementFadeTimeout);
        placementMessage.hidden = true;
        currentPlacementText = "";
    }

    console.log("Webcam stopped.");
}

/* 36. MOVE MODEL INTO AR */
function prepareModelForAR() {
    removePlacementAnchor();

    hasPlacedModel = false;
    hasDetectedSurface = false;
    isRepositioning = false;

    resetARModelTransform();

    placementGroup.visible = false;
    resetReticle();

    resetPlacementMessage("Move your phone slowly to scan for surfaces.");

    if (!currentModelObject) {
        console.warn("Model is still loading. It will enter AR when ready.");
        return;
    }

    // Remove from desktop scene.
    scene.remove(currentModelObject);

    // Reset local position and apply AR scale.
    currentModelObject.position.set(0, 0, 0);

    currentModelObject.scale.setScalar(
        AR_MODEL_SIZE / currentModelDimension
    );

    // Attach the model to the AR interaction group.
    placementGroup.add(currentModelObject);
    placementGroup.visible = false;
}

/* 37. RESTORE MODEL TO DESKTOP */
function restoreModelFromAR() {
    removePlacementAnchor();

    resetReticle();

    placementGroup.visible = false;
    hasPlacedModel = false;
    hasDetectedSurface = false;
    isRepositioning = false;

    resetARModelTransform();

    if (!currentModelObject) return;

    placementGroup.remove(currentModelObject);

    const offset = MODEL_OFFSETS[currentModel] || {
        x: 0,
        y: -0.35,
        z: 0
    };

    currentModelObject.position.set(
        offset.x,
        offset.y,
        offset.z
    );

    currentModelObject.scale.setScalar(
        MODEL_SIZE / currentModelDimension
    );

    scene.add(currentModelObject);
    resetCamera();

    console.log("Model restored to desktop viewer.");
}

/* 38. PLACE MODEL ON DETECTED SURFACE */
async function placeModelOnSurface(event) {
    if (!isARActive) return;
    if (performance.now() < suppressARSelectUntil) return;
    if (Array.from(arPointers.values()).some(pointer => pointer.moved)) return;
    if (isCreatingAnchor) return;

    // Once placed, only the "Move model" button can reposition it.
    if (hasPlacedModel) return;

    if (!hitTestSource || !hasDetectedSurface) {
        console.warn("No detected surface yet.");

        updatePlacementMessage(
            "No surface detected. Move your phone slowly and try again."
        );

        return;
    }

    if (!currentModelObject) {
        console.warn("3D model is not ready.");

        updatePlacementMessage(
            "Please wait for the 3D model to finish loading."
        );

        return;
    }

    const frame = event.frame;
    const referenceSpace = renderer.xr.getReferenceSpace();

    if (!frame || !referenceSpace) return;

    // Get the latest hit-test result from the tap event.
    const hitResults = frame.getHitTestResults(hitTestSource);
    const hit = hitResults.length > 0 ? hitResults[0] : null;
    const pose = hit ? hit.getPose(referenceSpace) : null;

    // Apply the detected surface transform.
    if (pose) {
        anchorMatrix.fromArray(pose.transform.matrix);

        anchorMatrix.decompose(
            arAnchorGroup.position,
            arAnchorGroup.quaternion,
            anchorScale
        );
    } else {
        arAnchorGroup.position.setFromMatrixPosition(reticle.matrix);

        const rotationMatrix = new THREE.Matrix4();
        rotationMatrix.extractRotation(reticle.matrix);

        arAnchorGroup.quaternion.setFromRotationMatrix(rotationMatrix);
    }

    // Show the model at its new position.
    placementGroup.visible = true;

    hasPlacedModel = true;
    hasDetectedSurface = false;
    isRepositioning = false;
    isReticleRepositioning = false;

    hideReticle();

    console.log("3D MODEL PLACED SUCCESSFULLY.");

    updatePlacementMessage(
        "Model placed! Walk around and enjoy the AR experience.",
        true
    );

    // Create a persistent WebXR anchor when supported.
    if (!hit || typeof hit.createAnchor !== "function") {
        console.warn(
            "WebXR Anchors API is unavailable. Using normal AR placement."
        );

        updatePlacementMessage(
            "Model placed. Persistent anchoring is unavailable on this device.",
            true
        );

        return;
    }

    isCreatingAnchor = true;

    const sessionAtPlacement = arSession;
    const requestID = ++anchorRequestID;

    try {
        const newAnchor = await hit.createAnchor();

        if (
            !isARActive ||
            arSession !== sessionAtPlacement ||
            requestID !== anchorRequestID
        ) {
            newAnchor.delete();
            return;
        }

        placementAnchor = newAnchor;

        console.log("PERSISTENT AR ANCHOR CREATED:", placementAnchor);

        updatePlacementMessage(
            "Model anchored! Walk around and enjoy the AR experience.",
            true
        );
    } catch (error) {
        if (requestID !== anchorRequestID) return;

        console.warn("WebXR anchor creation failed:", error);

        updatePlacementMessage(
            "Model placed, but persistent anchoring is unavailable on this device.",
            true
        );
    } finally {
        if (requestID === anchorRequestID) {
            isCreatingAnchor = false;
        }
    }
}

/* 38.1. MOVE MODEL BUTTON */
const moveButton = document.createElement("button");
moveButton.type = "button";
moveButton.textContent = "Move model 📍";
moveButton.hidden = true;
moveButton.style.cssText =
    "position:absolute; left:50%; bottom:96px; transform:translateX(-50%);" +
    "z-index:10; padding:12px 20px; border:0; border-radius:999px;" +
    "background:#2e7d32; color:#ffffff; font-weight:bold;";
container.appendChild(moveButton);

moveButton.addEventListener("click", () => {
    if (!isARActive || !hasPlacedModel) return;

    isRepositioning = true;
    hasPlacedModel = false;
    hasDetectedSurface = false;

    removePlacementAnchor();

    placementGroup.visible = false;
    arPointers.clear();
    hideReticle();

    resetPlacementMessage(
        "Scan for another surface, then tap to reposition your model."
    );
});

/* 38.2. KEEP BUTTON TAPS FROM COUNTING AS SURFACE TAPS */
container.addEventListener("beforexrselect", event => {
    if (event.target.closest("button, select, input, label, a")) {
        event.preventDefault();
    }
});

/* 39. WEBXR SURFACE DETECTION */
function updateHitTest(frame) {
    if (!isARActive || !frame || !hitTestSource) {
        hasDetectedSurface = false;
        hideReticle();
        return;
    }

    // Stop surface detection after placement unless repositioning.
    if (hasPlacedModel && !isRepositioning) {
        hasDetectedSurface = false;
        hideReticle();
        return;
    }

    const referenceSpace = renderer.xr.getReferenceSpace();

    if (!referenceSpace) {
        hasDetectedSurface = false;
        hideReticle();
        return;
    }

    const hitResults = frame.getHitTestResults(hitTestSource);

    if (!hitResults || hitResults.length === 0) {
        hasDetectedSurface = false;
        hideReticle();

        updatePlacementMessage(
            "Scanning... Move your phone slowly across a flat surface."
        );

        return;
    }

    // Use the closest detected surface.
    const hit = hitResults[0];
    const pose = hit.getPose(referenceSpace);

    if (!pose) {
        hasDetectedSurface = false;
        hideReticle();
        return;
    }

    reticle.matrix.fromArray(pose.transform.matrix);
    reticle.matrixWorldNeedsUpdate = true;

    hasDetectedSurface = true;

    showReticle();

    updatePlacementMessage(
        "Surface detected! Tap your screen to place the model."
    );

    reticle.updateMatrixWorld(true);
}

/* 39.1. UPDATE AR ANCHOR */
function updatePlacementAnchor(frame) {
    if (
        !isARActive ||
        !hasPlacedModel ||
        !placementAnchor ||
        !frame
    ) {
        return;
    }

    const referenceSpace = renderer.xr.getReferenceSpace();

    if (!referenceSpace) return;

    // Get the anchor's latest tracked position.
    const pose = frame.getPose(
        placementAnchor.anchorSpace,
        referenceSpace
    );

    // Keep the last valid transform if tracking is temporarily lost.
    if (!pose) return;

    anchorMatrix.fromArray(pose.transform.matrix);

    anchorMatrix.decompose(
        arAnchorGroup.position,
        arAnchorGroup.quaternion,
        anchorScale
    );
}

/* 40. START REAL WEBXR AR */
async function startARSession() {
    if (!navigator.xr) {
        throw new Error("WebXR is unavailable on this device.");
    }

    const supported = await navigator.xr.isSessionSupported("immersive-ar");

    if (!supported) {
        throw new Error("Immersive AR is not supported.");
    }

    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local");

    let session = null;

    try {
        // Request real-world AR.
        session = await navigator.xr.requestSession("immersive-ar", {
            requiredFeatures: ["hit-test"],
            optionalFeatures: [
                "local-floor",
                "dom-overlay",
                "anchors"
            ],
            domOverlay: {
                root: container
            }
        });

        arSession = session;

        session.addEventListener(
            "end",
            onARSessionEnd,
            { once: true }
        );

        // Stop webcam fallback.
        stopCameraTracks();

        cameraIsOn = false;
        cameraFeed.style.display = "none";

        // Connect WebXR to Three.js.
        await renderer.xr.setSession(session);

        // Get the actual rendering reference space.
        localReferenceSpace = renderer.xr.getReferenceSpace();

        if (!localReferenceSpace) {
            throw new Error("Unable to initialize AR reference space.");
        }

        // Create viewer reference space.
        viewerSpace = await session.requestReferenceSpace("viewer");

        // Initialize real-world hit testing.
        hitTestSource = await session.requestHitTestSource({
            space: viewerSpace
        });

        if (!hitTestSource) {
            throw new Error("Unable to create hit-test source.");
        }

        // Activate AR after successful initialization.
        isARActive = true;
        cameraIsOn = true;

        hasPlacedModel = false;
        hasDetectedSurface = false;
        isRepositioning = false;

        prepareModelForAR();

        // Disable desktop controls.
        controls.enabled = false;

        resetReticle();

        // Listen for screen taps.
        session.addEventListener("select", placeModelOnSurface);

        // Update UI.
        cameraToggle.textContent = "✕";
        cameraToggle.title = "Exit AR";

        cameraToggle.setAttribute("aria-label", "Exit AR");

        cameraMessage.textContent = "Real-world AR is active.";

        resetPlacementMessage(
            "Move your phone slowly to scan for surfaces."
        );

        console.log("========== AR DEBUG ==========");
        console.log("AR SESSION:", session);
        console.log("HIT TEST SOURCE:", hitTestSource);
        console.log("VIEWER SPACE:", viewerSpace);
        console.log("REFERENCE SPACE:", localReferenceSpace);
        console.log("ENABLED AR FEATURES:", session.enabledFeatures);
        console.log("AR ACTIVE:", isARActive);
        console.log("==============================");
    } catch (error) {
        console.error("AR STARTUP ERROR:", error);

        if (session) {
            try {
                await session.end();
            } catch (endError) {
                console.warn("Session cleanup:", endError);
            }
        }

        removePlacementAnchor();

        if (hitTestSource) {
            hitTestSource.cancel();
        }

        arSession = null;
        hitTestSource = null;
        viewerSpace = null;
        localReferenceSpace = null;

        isARActive = false;
        cameraIsOn = false;
        hasPlacedModel = false;
        hasDetectedSurface = false;
        isRepositioning = false;

        resetReticle();
        placementGroup.visible = false;
        resetARModelTransform();

        controls.enabled = true;

        throw error;
    }
}

/* 41. STOP WEBXR AR */
async function stopARSession() {
    if (!arSession) return;

    try {
        await arSession.end();
    } catch (error) {
        console.warn("Could not end AR session:", error);
    }
}

/* 42. AR SESSION ENDED */
function onARSessionEnd() {
    console.log("WebXR AR session ended.");

    removePlacementAnchor();

    if (hitTestSource) {
        hitTestSource.cancel();
        hitTestSource = null;
    }

    viewerSpace = null;
    localReferenceSpace = null;
    arSession = null;

    isARActive = false;
    cameraIsOn = false;
    hasPlacedModel = false;
    hasDetectedSurface = false;
    isRepositioning = false;

    resetReticle();
    placementGroup.visible = false;

    // Restore desktop model.
    restoreModelFromAR();

    // Restore OrbitControls.
    controls.enabled = true;

    // Restore camera button.
    cameraToggle.textContent = "📷";
    cameraToggle.title = "Start AR camera";

    cameraToggle.setAttribute("aria-label", "Start AR camera");

    cameraMessage.textContent = "AR session ended.";

    if (placementMessage) {
        clearTimeout(placementFadeTimeout);
        placementMessage.hidden = true;
        currentPlacementText = "";
    }

    console.log("Desktop viewer restored.");
}

/* 43. START AR OR WEBCAM FALLBACK */
async function startExperience() {
    cameraMessage.textContent = "Starting augmented reality...";

    try {
        // Try real AR first.
        await startARSession();
        return;
    } catch (error) {
        console.warn("Real AR unavailable:", error);

        const reason = error.message || "Unknown AR error";

        // Reset AR state.
        isARActive = false;
        controls.enabled = true;

        removePlacementAnchor();
        resetReticle();
        restoreModelFromAR();

        // Start webcam fallback.
        await startFallbackCamera();

        if (cameraIsOn) {
            cameraMessage.textContent =
                "Webcam overlay active. AR unavailable: " + reason;

            resetPlacementMessage(
                "Real-world surface placement is unavailable in webcam mode."
            );
        }
    }
}

/* 44. CAMERA / AR BUTTON */
cameraToggle.addEventListener("click", async () => {
    // Hide AR introduction hint.
    if (cameraHint) {
        cameraHint.hidden = true;
    }

    // Prevent overlapping camera requests.
    if (isStartingExperience) return;

    // Exit real AR.
    if (isARActive) {
        await stopARSession();
        return;
    }

    // Stop webcam fallback.
    if (cameraIsOn) {
        stopFallbackCamera();
        return;
    }

    // User interaction may unlock audio.
    if (!narrationPausedByUser && !narrationAudio.ended) {
        autoPlayNarration();
    }

    // Start AR or fallback.
    isStartingExperience = true;
    cameraToggle.disabled = true;

    try {
        await startExperience();
    } finally {
        isStartingExperience = false;
        cameraToggle.disabled = false;
    }
});

/* 45. RESPONSIVE VIEWER */
function resizeViewer() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
}

window.addEventListener("resize", resizeViewer);

/* 46. ANIMATION LOOP */
const clock = new THREE.Clock();

function animate(time, frame) {
    const delta = Math.min(clock.getDelta(), 0.05);

    // Update GLB animations.
    if (currentMixer) {
        currentMixer.update(delta);
    }

    // Update the persistent AR anchor and surface detection.
    if (isARActive && frame) {
        updatePlacementAnchor(frame);

        if (!hasPlacedModel || isRepositioning) {
            updateHitTest(frame);
        }
    }

    // Smoothly fade the AR reticle.
    reticleMaterial.opacity += (
        targetReticleOpacity - reticleMaterial.opacity
    ) * Math.min(delta * 5, 1);

    // Hide the reticle after fading out.
    if (
        reticleMaterial.opacity <= 0.01 &&
        targetReticleOpacity === 0
    ) {
        reticleMaterial.opacity = 0;
        reticle.visible = false;
    }

    // Show the move button only while a model is placed in AR.
    moveButton.hidden = !(isARActive && hasPlacedModel);

    // Desktop orbit controls only.
    if (!isARActive) {
        controls.update();
    }

    renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

/* 47. CLEANUP */
window.addEventListener("beforeunload", () => {
    // Stop camera.
    stopCameraTracks();
    cameraIsOn = false;

    // Remove AR anchor.
    removePlacementAnchor();

    // Clear placement message timer.
    clearTimeout(placementFadeTimeout);

    // Stop narration.
    narrationAudio.pause();
    narrationAudio.removeAttribute("src");
    narrationAudio.load();

    // Stop progress animation.
    cancelAnimationFrame(progressAnimationFrame);

    // Stop AR hit testing.
    if (hitTestSource) {
        hitTestSource.cancel();
        hitTestSource = null;
    }

    // Dispose current model.
    removeCurrentModel();

    // Dispose Three.js controls and resources.
    controls.dispose();
    reticleGeometry.dispose();
    reticleMaterial.dispose();
    dracoLoader.dispose();

    renderer.setAnimationLoop(null);
    renderer.dispose();
});

/* 48. INITIALIZE VIEWER */
languageSelect.value = currentLanguage;
narrationAudio.muted = isMuted;

progressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;

resetAudioProgress();
updateModelSelection();
updatePlayButton();
resizeViewer();

cameraFeed.style.display = "none";
cameraMessage.textContent = "Camera is currently off.";

if (placementMessage) {
    placementMessage.hidden = true;
}

// Load first available model.
loadModel(1);

console.log("Kinoingan & Suminundu 3D viewer initialized.");
