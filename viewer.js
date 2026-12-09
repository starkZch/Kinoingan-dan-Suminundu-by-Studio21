
// ============================================================
// KINOINGAN & SUMINUNDU
// CAMERA-BASED 3D MODEL VIEWER
// Three.js + GLTFLoader + OrbitControls
// ============================================================



// 1. IMPORTS & CONFIGURATION


import * as THREE from "three";

import { GLTFLoader } from
    "three/addons/loaders/GLTFLoader.js";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";


const TOTAL_MODELS = 12;
const AVAILABLE_MODELS = [1, 2, 3, 4, 6, 8, 9, 11];
const AVAILABLE_LANGUAGES = ["en", "bm", "dusun"];

const MODEL_SIZE = 3;
const MODEL_VERTICAL_OFFSET = 0.25;

const CIRCLE_RADIUS = 45;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

const CAMERA_WIDTH = 1920;
const CAMERA_HEIGHT = 1080;



// 2. VIEWER STATE


let currentModel = 1;
let currentLanguage = "en";

let currentModelObject = null;
let currentMixer = null;

let isMuted = false;
let isNarrationPlaying = false;

let loadRequestNumber = 0;
let progressAnimationFrame = null;

// Camera state.
let cameraStream = null;
let cameraDevices = [];
let currentCameraIndex = -1;
let isStartingCamera = false;
let cameraMessageTimeout = null;



// 3. HTML ELEMENTS


// Viewer.
const container = document.getElementById("model-container");
const loadingMessage = document.getElementById("loading-message");
const modelNumber = document.getElementById("model-number");
const modelButtons = document.querySelectorAll(".model-button");

// Language and sound.
const languageSelect = document.getElementById("language-select");
const soundToggle = document.getElementById("sound-toggle");

// Narration.
const narrationToggle = document.getElementById("narration-toggle");
const narrationAudio = document.getElementById("narration-audio");
const narrationStatus = document.getElementById("narration-status");

// Navigation.
const previousButton = document.getElementById("previous-model");
const nextButton = document.getElementById("next-model");

// Audio progress.
const progressRing = document.querySelector(".progress-ring-fill");
const currentTimeDisplay = document.getElementById("current-time");
const totalDurationDisplay = document.getElementById("total-duration");
const playIcon = document.getElementById("play-icon");

// Camera.
const cameraFeed = document.getElementById("camera-feed");
const cameraToggle = document.getElementById("camera-toggle");
const cameraSwitch = document.getElementById("camera-switch");
const cameraMessage = document.getElementById("camera-message");



// 4. CHECK REQUIRED ELEMENTS


const requiredElements = {
    container,
    loadingMessage,
    modelNumber,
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
    playIcon
};

for (const [name, element] of Object.entries(requiredElements)) {
    if (!element) {
        throw new Error(`Missing HTML element: ${name}`);
    }
}

const cameraElementsAvailable = Boolean(
    cameraFeed &&
    cameraToggle &&
    cameraSwitch &&
    cameraMessage
);

if (!cameraElementsAvailable) {
    console.warn("Camera HTML elements are missing.");
}



// 5. THREE.JS SCENE & RENDERER

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    45,
    1,
    0.1,
    1000
);

camera.position.set(0, 0.3, 4.5);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 2)
);

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);

renderer.domElement.style.background = "transparent";
renderer.domElement.style.position = "absolute";
renderer.domElement.style.inset = "0";
renderer.domElement.style.zIndex = "1";

container.appendChild(renderer.domElement);



// 6. ORBIT CONTROLS

const controls = new OrbitControls(
    camera,
    renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.enableRotate = true;
controls.enableZoom = true;
controls.zoomToCursor = true;

controls.minDistance = 0.5;
controls.maxDistance = 15;

controls.enablePan = false;
controls.target.set(0, 0, 0);
controls.update();



// 7. LIGHTING


scene.add(
    new THREE.AmbientLight(0xffffff, 1.5)
);

const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
);

directionalLight.position.set(5, 8, 5);
scene.add(directionalLight);

scene.add(
    new THREE.HemisphereLight(
        0xf4ead8,
        0x765b43,
        1
    )
);



// 8. GLTF LOADER


const loader = new GLTFLoader();



// 9. CAMERA SYSTEM


function showCameraMessage(message, duration = 3000) {
    if (!cameraMessage) return;

    clearTimeout(cameraMessageTimeout);

    cameraMessage.textContent = message;
    cameraMessage.classList.add("show");

    cameraMessageTimeout = setTimeout(() => {
        cameraMessage.classList.remove("show");
    }, duration);
}

function hideCameraMessage() {
    if (!cameraMessage) return;

    clearTimeout(cameraMessageTimeout);
    cameraMessage.classList.remove("show");
}

function updateCameraButtons(isActive) {
    if (!cameraElementsAvailable) return;

    cameraToggle.textContent = "📷";

    cameraToggle.title = isActive
        ? "Turn camera off"
        : "Turn camera on";

    cameraToggle.setAttribute(
        "aria-label",
        isActive ? "Turn camera off" : "Turn camera on"
    );

    cameraSwitch.disabled =
        !isActive || cameraDevices.length < 2;
}

function stopCameraTracks() {
    if (!cameraStream) return;

    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
}

async function detectCameras() {
    if (!navigator.mediaDevices?.enumerateDevices) {
        cameraDevices = [];
        updateCameraButtons(Boolean(cameraStream));
        return;
    }

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();

        cameraDevices = devices.filter(
            device => device.kind === "videoinput"
        );

        if (cameraStream) {
            const activeDeviceId = cameraStream
                .getVideoTracks()[0]
                ?.getSettings().deviceId;

            currentCameraIndex = cameraDevices.findIndex(
                device => device.deviceId === activeDeviceId
            );
        }

        updateCameraButtons(Boolean(cameraStream));

    } catch (error) {
        console.warn("Unable to detect cameras:", error);
    }
}

async function startCamera(deviceId = null) {
    if (!cameraElementsAvailable || isStartingCamera) return;

    if (!navigator.mediaDevices?.getUserMedia) {
        showCameraMessage(
            "Camera access requires HTTPS or localhost."
        );
        return;
    }

    isStartingCamera = true;
    cameraToggle.disabled = true;

    showCameraMessage("Starting camera...");

    try {
        const isMobile =
            /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        const videoConstraints = {
            width: { ideal: CAMERA_WIDTH },
            height: { ideal: CAMERA_HEIGHT }
        };

        if (deviceId) {
            videoConstraints.deviceId = { exact: deviceId };
        } else {
            videoConstraints.facingMode = {
                ideal: isMobile ? "environment" : "user"
            };
        }

        const newStream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false
        });

        stopCameraTracks();

        cameraStream = newStream;
        cameraFeed.srcObject = cameraStream;
        cameraFeed.style.display = "block";

        const activeDeviceId = cameraStream
            .getVideoTracks()[0]
            .getSettings().deviceId;

        await cameraFeed.play();

        await detectCameras();

        currentCameraIndex = cameraDevices.findIndex(
            device => device.deviceId === activeDeviceId
        );

        updateCameraButtons(true);
        hideCameraMessage();

    } catch (error) {
        console.error("Camera error:", error);

        let message = "Unable to access the camera. Check camera permissions.";

        if (error.name === "NotAllowedError") {
            message = "Camera permission denied. Allow camera access in your browser.";
        } else if (error.name === "NotFoundError") {
            message = "No camera was found on this device.";
        } else if (error.name === "NotReadableError") {
            message = "Camera is unavailable. It may be in use by another application or browser tab.";
        } else if (
            error.name === "SecurityError" ||
            !window.isSecureContext
        ) {
            message = "Camera access requires HTTPS or localhost.";
        }

        showCameraMessage(message, 4000);

        stopCameraTracks();

        cameraFeed.srcObject = null;
        cameraFeed.style.display = "none";

        updateCameraButtons(false);

    } finally {
        isStartingCamera = false;
        cameraToggle.disabled = false;
    }
}

async function switchCamera() {
    if (
        !cameraStream ||
        cameraDevices.length < 2 ||
        currentCameraIndex < 0 ||
        isStartingCamera
    ) {
        return;
    }

    const nextIndex =
        (currentCameraIndex + 1) % cameraDevices.length;

    const nextDevice = cameraDevices[nextIndex];

    if (!nextDevice?.deviceId) {
        showCameraMessage("Unable to identify the other camera.");
        return;
    }

    // Release the current camera before switching.
    stopCameraTracks();

    cameraFeed.pause();
    cameraFeed.srcObject = null;

    cameraSwitch.disabled = true;

    await startCamera(nextDevice.deviceId);
}

function stopCamera() {
    stopCameraTracks();

    if (cameraFeed) {
        cameraFeed.pause();
        cameraFeed.srcObject = null;
        cameraFeed.style.display = "none";
    }

    currentCameraIndex = -1;
    cameraDevices = [];

    updateCameraButtons(false);

    showCameraMessage("Camera is off.", 3000);
}


// Camera event listeners.
if (cameraElementsAvailable) {
    cameraToggle.addEventListener("click", async () => {
        if (cameraStream) {
            stopCamera();
        } else {
            await startCamera();
        }
    });

    cameraSwitch.addEventListener("click", switchCamera);

    updateCameraButtons(false);
}

if (navigator.mediaDevices?.addEventListener) {
    navigator.mediaDevices.addEventListener(
        "devicechange",
        detectCameras
    );
}



// 10. MODEL SELECTION


function updateModelSelection() {
    modelNumber.textContent =
        `MODEL ${String(currentModel).padStart(2, "0")} / ${TOTAL_MODELS}`;

    modelButtons.forEach(button => {
        button.classList.toggle(
            "active",
            Number(button.dataset.model) === currentModel
        );
    });
}



// 11. RESET MODEL CAMERA VIEW


function resetCameraView() {
    camera.position.set(0, 0.3, 4.5);

    controls.target.set(0, 0, 0);
    controls.update();
}



// 12. REMOVE PREVIOUS MODEL


function disposeMaterial(material) {
    if (!material) return;

    Object.values(material).forEach(value => {
        if (value?.isTexture) {
            value.dispose();
        }
    });

    material.dispose();
}

function removeCurrentModel() {
    if (currentMixer) {
        currentMixer.stopAllAction();
        currentMixer = null;
    }

    if (!currentModelObject) return;

    scene.remove(currentModelObject);

    currentModelObject.traverse(object => {
        if (!object.isMesh) return;

        object.geometry?.dispose();

        if (Array.isArray(object.material)) {
            object.material.forEach(disposeMaterial);
        } else {
            disposeMaterial(object.material);
        }
    });

    currentModelObject = null;
}



// 13. POSITION & SCALE MODEL


function positionModel(model) {
    model.updateMatrixWorld(true);

    const boundingBox = new THREE.Box3().setFromObject(model);

    const center = boundingBox.getCenter(new THREE.Vector3());
    const size = boundingBox.getSize(new THREE.Vector3());

    const maxDimension = Math.max(size.x, size.y, size.z);

    model.position.sub(center);

    const modelWrapper = new THREE.Group();
    modelWrapper.add(model);

    const scale = maxDimension > 0
        ? MODEL_SIZE / maxDimension
        : 1;

    modelWrapper.scale.setScalar(scale);
    modelWrapper.position.y = MODEL_VERTICAL_OFFSET;

    const halfHeight = (size.y * scale) / 2;
    const groundY = -halfHeight;

    // Ground shadow.
    const shadowGeometry = new THREE.CircleGeometry(0.5, 64);

    const shadowMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.20,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    const modelShadow = new THREE.Mesh(
        shadowGeometry,
        shadowMaterial
    );

    modelShadow.rotation.x = -Math.PI / 2;

    modelShadow.position.set(
        0,
        groundY - 0.015,
        0
    );

    modelShadow.scale.set(
        Math.max(size.x * scale * 0.65, 0.5),
        Math.max(size.z * scale * 0.65, 0.5),
        1
    );

    modelShadow.renderOrder = 1;
    modelWrapper.add(modelShadow);

    return modelWrapper;
}



// 14. LOAD 3D MODEL


async function loadModel(modelNumberValue) {
    if (!AVAILABLE_MODELS.includes(modelNumberValue)) return;

    currentModel = modelNumberValue;

    const requestID = ++loadRequestNumber;

    updateModelSelection();
    removeCurrentModel();

    narrationAudio.pause();
    narrationAudio.currentTime = 0;

    isNarrationPlaying = false;

    updatePlayButton();
    resetAudioProgress();
    resetCameraView();

    loadingMessage.style.display = "block";
    loadingMessage.textContent = "Loading 3D Model...";

    narrationStatus.textContent = "Please wait while the model loads.";

    updateNarration();

    const modelPath = `assets/models/${currentModel}.glb`;

    try {
        const gltf = await loader.loadAsync(modelPath);

        if (requestID !== loadRequestNumber) return;

        const model = gltf.scene;
        const modelWrapper = positionModel(model);

        scene.add(modelWrapper);
        currentModelObject = modelWrapper;

        // Play GLB animations.
        if (gltf.animations.length > 0) {
            currentMixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach(clip => {
                const action = currentMixer.clipAction(clip);
                action.reset();
                action.play();
            });
        }

        loadingMessage.style.display = "none";

        await autoPlayNarration(requestID);

    } catch (error) {
        if (requestID !== loadRequestNumber) return;

        console.error("Model loading error:", error);

        loadingMessage.style.display = "block";
        loadingMessage.textContent =
            `Unable to load model ${currentModel}.`;

        narrationStatus.textContent =
            "Please check that the model file exists in assets/models.";
    }
}



// 15. NARRATION SOURCE & AUTOPLAY


function updateNarration() {
    narrationAudio.src =
        `assets/audio/sound/${currentLanguage}/${currentModel}.mp3`;

    narrationAudio.load();

    resetAudioProgress();
}

async function autoPlayNarration(requestID = loadRequestNumber) {
    try {
        narrationAudio.currentTime = 0;

        await narrationAudio.play();

        if (requestID !== loadRequestNumber) return;

        narrationStatus.textContent =
            "Narration is playing automatically.";

    } catch (error) {
        if (requestID !== loadRequestNumber) return;

        console.warn("Narration autoplay unavailable:", error);

        narrationStatus.textContent =
            "Press play to start the narration.";
    }

    updatePlayButton();
}



// 16. PLAY / PAUSE BUTTON


function updatePlayButton() {
    playIcon.textContent = isNarrationPlaying ? "Ⅱ" : "▶";

    narrationToggle.setAttribute(
        "aria-label",
        isNarrationPlaying ? "Pause narration" : "Play narration"
    );
}

narrationToggle.addEventListener("click", async () => {
    if (narrationAudio.paused) {
        try {
            await narrationAudio.play();

            narrationStatus.textContent = "Narration is playing.";

        } catch (error) {
            console.error("Narration playback error:", error);

            narrationStatus.textContent =
                "Unable to play narration. Check the audio file.";
        }
    } else {
        narrationAudio.pause();
        narrationStatus.textContent = "Narration paused.";
    }
});



// 17. AUDIO TIME & PROGRESS


function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
        return "0:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function resetAudioProgress() {
    if (progressAnimationFrame !== null) {
        cancelAnimationFrame(progressAnimationFrame);
        progressAnimationFrame = null;
    }

    progressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;
    progressRing.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;

    currentTimeDisplay.textContent = "0:00";
    totalDurationDisplay.textContent = "0:00";
}

function updateAudioProgress() {
    const duration = narrationAudio.duration;
    const currentTime = narrationAudio.currentTime;

    if (!Number.isFinite(duration) || duration <= 0) return;

    const progress = Math.min(currentTime / duration, 1);

    progressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;
    progressRing.style.strokeDashoffset =
        CIRCLE_CIRCUMFERENCE * (1 - progress);

    currentTimeDisplay.textContent = formatTime(currentTime);
    totalDurationDisplay.textContent = formatTime(duration);
}

function animateAudioProgress() {
    updateAudioProgress();

    if (!narrationAudio.paused && !narrationAudio.ended) {
        progressAnimationFrame =
            requestAnimationFrame(animateAudioProgress);
    } else {
        progressAnimationFrame = null;
    }
}

function startProgressAnimation() {
    if (progressAnimationFrame !== null) {
        cancelAnimationFrame(progressAnimationFrame);
    }

    animateAudioProgress();
}

function stopProgressAnimation() {
    if (progressAnimationFrame !== null) {
        cancelAnimationFrame(progressAnimationFrame);
        progressAnimationFrame = null;
    }

    updateAudioProgress();
}


// Audio event listeners.
narrationAudio.addEventListener("loadedmetadata", () => {
    totalDurationDisplay.textContent =
        formatTime(narrationAudio.duration);

    updateAudioProgress();
});

narrationAudio.addEventListener("timeupdate", updateAudioProgress);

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

    narrationStatus.textContent =
        "Narration file could not be found or played.";
});



// 18. LANGUAGE SELECTION


languageSelect.addEventListener("change", async () => {
    const selectedLanguage = languageSelect.value;

    if (!AVAILABLE_LANGUAGES.includes(selectedLanguage)) return;

    currentLanguage = selectedLanguage;

    narrationAudio.pause();
    narrationAudio.currentTime = 0;

    updateNarration();

    await autoPlayNarration();
});



// 19. MUTE / UNMUTE


soundToggle.addEventListener("click", () => {
    isMuted = !isMuted;

    narrationAudio.muted = isMuted;

    soundToggle.textContent = isMuted ? "🔇" : "🔊";

    soundToggle.title = isMuted
        ? "Unmute narration"
        : "Mute narration";

    soundToggle.setAttribute(
        "aria-label",
        isMuted ? "Unmute narration" : "Mute narration"
    );
});



// 20. MODEL NAVIGATION


modelButtons.forEach(button => {
    button.addEventListener("click", () => {
        if (button.disabled) return;

        loadModel(Number(button.dataset.model));
    });
});

function changeModel(direction) {
    const currentIndex = AVAILABLE_MODELS.indexOf(currentModel);

    const nextIndex =
        (currentIndex + direction + AVAILABLE_MODELS.length)
        % AVAILABLE_MODELS.length;

    loadModel(AVAILABLE_MODELS[nextIndex]);
}

previousButton.addEventListener("click", () => changeModel(-1));
nextButton.addEventListener("click", () => changeModel(1));



// 21. RESIZE VIEWER


function resizeViewer() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
}

const resizeObserver = new ResizeObserver(resizeViewer);

resizeObserver.observe(container);
window.addEventListener("resize", resizeViewer);

resizeViewer();



// 22. ANIMATION LOOP


const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    if (currentMixer) {
        currentMixer.update(delta);
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();



// 23. CLEANUP


function cleanupViewer() {
    stopCameraTracks();

    if (cameraFeed) {
        cameraFeed.pause();
        cameraFeed.srcObject = null;
    }

    clearTimeout(cameraMessageTimeout);

    narrationAudio.pause();

    if (progressAnimationFrame !== null) {
        cancelAnimationFrame(progressAnimationFrame);
    }

    resizeObserver.disconnect();
}

window.addEventListener("pagehide", cleanupViewer);



// 24. INITIALIZATION


languageSelect.value = currentLanguage;
narrationAudio.muted = isMuted;

resetAudioProgress();
updateModelSelection();
updatePlayButton();

if (cameraElementsAvailable) {
    updateCameraButtons(false);

    showCameraMessage(
        "Camera is off. Press the camera button to start."
    );
}

loadModel(1);
