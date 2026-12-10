
 // ============================================================
 // KINOINGAN & SUMINUNDU
 // 3D MODEL VIEWER + REAL-WORLD AUGMENTED REALITY
 //
 // Three.js + GLTFLoader + OrbitControls + WebXR Hit Test
 //
 // SUPPORTED PHONES:
 // Real-world AR surface detection and model placement.
 //
 // LAPTOPS / UNSUPPORTED DEVICES:
 // Webcam background with 3D model overlay.
 // ============================================================


// ============================================================
// 1. IMPORTS
// ============================================================

import * as THREE from "three";

import { GLTFLoader } from
    "three/addons/loaders/GLTFLoader.js";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";


// ============================================================
// 2. CONFIGURATION
// ============================================================

const TOTAL_MODELS = 12;

const AVAILABLE_MODELS = [1, 2, 3, 6, 9, 11];

const AVAILABLE_LANGUAGES = ["en", "bm", "dusun"];

// Desktop viewer model size
const MODEL_SIZE = 3;

const MODEL_OFFSETS = {

    1: { x: 0.15, y: -0.95, z: 0.00 },
    2: { x: 0.15, y: -0.95, z: 0.00 },
    3: { x: 0.15, y: -0.95, z: 0.00 },

    6: { x: -0.05, y: -0.98, z: 0.00 },
    9: { x: -0.05, y: -0.98, z: 0.00 },
    11: { x: -0.12, y: -0.98, z: 0.00 }

};

// Real-world AR model size, in approximate metres
const AR_MODEL_SIZE = 0.5;

const CIRCLE_RADIUS = 45;

const CIRCLE_CIRCUMFERENCE =
    2 * Math.PI * CIRCLE_RADIUS;


// ============================================================
// 3. VIEWER STATE
// ============================================================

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


// ============================================================
// 4. CAMERA AND AR STATE
// ============================================================

let cameraStream = null;

let cameraIsOn = false;

let currentFacingMode = "environment";

let videoDevices = [];

let activeDeviceId = null;

let arSession = null;

let hitTestSource = null;

let viewerSpace = null;

let localReferenceSpace = null;

let isARActive = false;

let hasPlacedModel = false;


// Only enable front/back camera switching on mobile devices.

const isMobileDevice =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);


// ============================================================
// 5. HTML ELEMENTS
// ============================================================

const container =
    document.getElementById("model-container");

const loadingMessage =
    document.getElementById("loading-message");

const modelNumber =
    document.getElementById("model-number");

const modelButtons =
    document.querySelectorAll(".model-button");

const languageSelect =
    document.getElementById("language-select");

const soundToggle =
    document.getElementById("sound-toggle");

const narrationToggle =
    document.getElementById("narration-toggle");

const narrationAudio =
    document.getElementById("narration-audio");

const narrationStatus =
    document.getElementById("narration-status");

const previousButton =
    document.getElementById("previous-model");

const nextButton =
    document.getElementById("next-model");

const progressRing =
    document.querySelector(".progress-ring-fill");

const currentTimeDisplay =
    document.getElementById("current-time");

const totalDurationDisplay =
    document.getElementById("total-duration");

const playIcon =
    document.getElementById("play-icon");


// CAMERA ELEMENTS

const cameraFeed =
    document.getElementById("camera-feed");

const cameraToggle =
    document.getElementById("camera-toggle");

const cameraSwitch =
    document.getElementById("camera-switch");

const cameraMessage =
    document.getElementById("camera-message");

const placementMessage =
    document.getElementById("placement-message");


// ============================================================
// 6. CHECK REQUIRED HTML ELEMENTS
// ============================================================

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
    cameraSwitch,
    cameraMessage
];

if (requiredElements.some(element => !element)) {

    throw new Error(
        "A required viewer HTML element is missing. Check your HTML IDs."
    );

}


// ============================================================
// 7. MODEL BUTTON AVAILABILITY
// ============================================================

modelButtons.forEach(button => {

    const modelID = Number(button.dataset.model);

    button.disabled =
        !AVAILABLE_MODELS.includes(modelID);

});


// ============================================================
// 8. THREE.JS SCENE
// ============================================================

const scene = new THREE.Scene();


// CAMERA

const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.01,
    1000
);

camera.position.set(0, 0.3, 4.5);


// RENDERER

const renderer = new THREE.WebGLRenderer({

    antialias: true,

    alpha: true

});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.setClearColor(0x000000, 0);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap;


// Enable WebXR

renderer.xr.enabled = true;


// Canvas layering

renderer.domElement.style.position = "absolute";

renderer.domElement.style.inset = "0";

renderer.domElement.style.width = "100%";

renderer.domElement.style.height = "100%";

renderer.domElement.style.zIndex = "1";

container.appendChild(renderer.domElement);


// ============================================================
// 9. CAMERA VIDEO LAYOUT
// ============================================================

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


// ============================================================
// 10. ORBIT CONTROLS
// ============================================================

const controls = new OrbitControls(
    camera,
    renderer.domElement
);

controls.enableDamping = true;

controls.dampingFactor = 0.05;

controls.enableRotate = true;

controls.enableZoom = true;

controls.minDistance = 0.5;

controls.maxDistance = 15;

controls.enablePan = false;

controls.target.set(0, 0, 0);

controls.update();


// ============================================================
// 11. LIGHTING
// ============================================================

scene.add(
    new THREE.AmbientLight(
        0xffffff,
        1.5
    )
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


// ============================================================
// 12. AR PLACEMENT GROUP
// ============================================================

// The model will be attached to this group.
// The group follows the real-world surface position.

const placementGroup = new THREE.Group();

placementGroup.visible = false;

scene.add(placementGroup);


// ============================================================
// 13. AR RETICLE
// ============================================================

// This ring indicates where a real-world surface was detected.

const reticleGeometry = new THREE.RingGeometry(
    0.07,
    0.10,
    32
);

reticleGeometry.rotateX(-Math.PI / 2);


const reticleMaterial = new THREE.MeshBasicMaterial({

    color: 0xd9b46a,

    side: THREE.DoubleSide

});


const reticle = new THREE.Mesh(
    reticleGeometry,
    reticleMaterial
);

reticle.matrixAutoUpdate = false;

reticle.visible = false;

scene.add(reticle);


// ============================================================
// 14. GLTF LOADER
// ============================================================

const loader = new GLTFLoader();


// ============================================================
// 15. UPDATE MODEL SELECTION
// ============================================================

function updateModelSelection() {

    if (modelNumber) {

        modelNumber.textContent =
            `MODEL ${String(currentModel).padStart(2, "0")} / ${TOTAL_MODELS}`;

    }


    modelButtons.forEach(button => {

        const buttonModel =
            Number(button.dataset.model);

        button.classList.toggle(
            "active",
            buttonModel === currentModel
        );

    });

}


// ============================================================
// 16. RESET VIEWER CAMERA
// ============================================================

function resetCamera() {

    camera.position.set(0, 0.3, 4.5);

    controls.target.set(0, 0, 0);

    controls.update();

}


// ============================================================
// 17. DISPOSE MODEL RESOURCES
// ============================================================

function disposeModelScene(model) {

    model.traverse(object => {

        if (!object.isMesh) return;


        if (object.geometry) {

            object.geometry.dispose();

        }


        const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];


        materials.forEach(material => {

            if (!material) return;


            Object.values(material).forEach(value => {

                if (value && value.isTexture) {

                    value.dispose();

                }

            });


            material.dispose();

        });

    });

}


// ============================================================
// 18. REMOVE CURRENT MODEL
// ============================================================

function removeCurrentModel() {

    if (currentMixer) {

        currentMixer.stopAllAction();

        currentMixer = null;

    }


    if (currentModelObject) {

        scene.remove(currentModelObject);

        placementGroup.remove(currentModelObject);

        disposeModelScene(currentModelObject);

        currentModelObject = null;

    }

}


// ============================================================
// 19. CENTER AND SCALE MODEL
// ============================================================

function positionModel(model) {

    // Update all model transforms.

    model.updateMatrixWorld(true);


    // Calculate bounding box.

    const boundingBox =
        new THREE.Box3().setFromObject(model);


    const center =
        boundingBox.getCenter(new THREE.Vector3());


    const size =
        boundingBox.getSize(new THREE.Vector3());


    currentModelDimension = Math.max(
        size.x,
        size.y,
        size.z
    );


    if (currentModelDimension <= 0) {

        currentModelDimension = 1;

    }


    // Create wrapper.

    const wrapper = new THREE.Group();

    wrapper.add(model);


    // Center model horizontally.

    model.position.x -= center.x;

    model.position.z -= center.z;


    // Place model's bottom at its local ground level.

    model.position.y -= boundingBox.min.y;


    model.updateMatrixWorld(true);


    // Scale model according to viewing mode.

    const targetSize =
        isARActive ? AR_MODEL_SIZE : MODEL_SIZE;


    wrapper.scale.setScalar(
        targetSize / currentModelDimension
    );


    // IMPORTANT:
    // Normal 3D viewer starts at ground level.
    // Only AR placement determines its real-world height.

    wrapper.position.set(0, 0, 0);


    wrapper.userData.originalDimension =
        currentModelDimension;


    return wrapper;

}


// ============================================================
// 20. RESET AUDIO PROGRESS
// ============================================================

function resetAudioProgress() {

    cancelAnimationFrame(progressAnimationFrame);

    progressAnimationFrame = null;


    progressRing.style.strokeDasharray =
        CIRCLE_CIRCUMFERENCE;

    progressRing.style.strokeDashoffset =
        CIRCLE_CIRCUMFERENCE;


    currentTimeDisplay.textContent = "0:00";

    totalDurationDisplay.textContent = "0:00";

}


// ============================================================
// 21. UPDATE PLAY BUTTON
// ============================================================

function updatePlayButton() {

    playIcon.textContent =
        isNarrationPlaying ? "Ⅱ" : "▶";


    narrationToggle.setAttribute(
        "aria-label",
        isNarrationPlaying
            ? "Pause narration"
            : "Play narration"
    );

}


// ============================================================
// 22. UPDATE NARRATION SOURCE
// ============================================================

function updateNarration() {

    const requestID = ++audioRequestNumber;


    const audioPath =
        `assets/audio/sound/${currentLanguage}/${currentModel}.mp3`;


    narrationAudio.pause();

    narrationAudio.removeAttribute("src");

    narrationAudio.load();


    narrationAudio.src = audioPath;

    narrationAudio.load();


    isNarrationPlaying = false;

    updatePlayButton();

    resetAudioProgress();


    narrationStatus.textContent =
        "Preparing narration...";


    console.log("Loading narration:", audioPath);


    return requestID;

}


// ============================================================
// 23. PLAY NARRATION
// ============================================================

async function autoPlayNarration(
    audioID = audioRequestNumber
) {

    if (audioID !== audioRequestNumber) return;


    try {

        // Attempt playback immediately.
        // Browser autoplay restrictions may still apply.

        await narrationAudio.play();


        if (audioID !== audioRequestNumber) {

            narrationAudio.pause();

            return;

        }


        isNarrationPlaying = true;

        narrationStatus.textContent =
            "Narration is playing.";


    } catch (error) {

        if (audioID !== audioRequestNumber) return;


        console.warn(
            "Narration autoplay failed:",
            error
        );


        isNarrationPlaying = false;


        if (error.name === "NotAllowedError") {

            narrationStatus.textContent =
                "Model ready. Press play to hear the narration.";

        } else {

            narrationStatus.textContent =
                "Unable to play narration. Check the audio file.";

        }

    }


    updatePlayButton();

}


// ============================================================
// 24. LOAD 3D MODEL
// ============================================================

async function loadModel(modelNumberValue) {

    if (!AVAILABLE_MODELS.includes(modelNumberValue)) {

        console.warn(
            `Model ${modelNumberValue} is unavailable.`
        );

        return;

    }


    currentModel = modelNumberValue;

    const requestID = ++loadRequestNumber;


    updateModelSelection();


    // Remove old model.

    removeCurrentModel();


    // Reset placement when selecting another model.

    if (isARActive) {

        hasPlacedModel = false;

        placementGroup.visible = false;

    }


    // Reset narration.

    narrationAudio.pause();

    narrationAudio.currentTime = 0;


    // Load new audio.

    const audioID = updateNarration();


    // Try autoplay immediately.

    autoPlayNarration(audioID);


    // Reset desktop camera only outside AR.

    if (!isARActive) {

        resetCamera();

    }


    loadingMessage.hidden = false;

    loadingMessage.style.display = "block";

    loadingMessage.textContent =
        `Loading Model ${String(currentModel).padStart(2, "0")}...`;


    narrationStatus.textContent =
        "Loading your 3D experience.";


    const modelPath =
        `assets/models/${currentModel}.glb`;


    console.log("Loading model:", modelPath);


    try {

        const gltf = await loader.loadAsync(modelPath);


        // Ignore outdated loading requests.

        if (requestID !== loadRequestNumber) {

            disposeModelScene(gltf.scene);

            return;

        }


        const model = gltf.scene;


        // Center and scale.

        const wrapper = positionModel(model);


        currentModelObject = wrapper;


        // Add model to the correct scene group.

        if (isARActive) {

    placementGroup.add(wrapper);

    placementGroup.visible = hasPlacedModel;

} else {

    scene.add(wrapper);

    const offset = MODEL_OFFSETS[currentModel] || {
        x: 0,
        y: -0.35,
        z: 0
    };

    wrapper.position.set(
        offset.x,
        offset.y,
        offset.z
    );

}

        // GLB animations.

        if (
            gltf.animations &&
            gltf.animations.length > 0
        ) {

            currentMixer =
                new THREE.AnimationMixer(model);


            gltf.animations.forEach(clip => {

                const action =
                    currentMixer.clipAction(clip);

                action.reset();

                action.play();

            });

        }


        wrapper.updateMatrixWorld(true);


        loadingMessage.hidden = true;

        loadingMessage.style.display = "none";


        console.log(
            `Model ${currentModel} loaded successfully.`
        );


    } catch (error) {

        if (requestID !== loadRequestNumber) return;


        console.error(
            `Failed to load ${modelPath}:`,
            error
        );


        loadingMessage.hidden = false;

        loadingMessage.style.display = "block";

        loadingMessage.textContent =
            "Unable to load this 3D model.";


        narrationStatus.textContent =
            `Could not load Model ${currentModel}. Check the model file path.`;

    }

}


// ============================================================
// 25. AUDIO TIME FORMATTING
// ============================================================

function formatTime(seconds) {

    if (
        !Number.isFinite(seconds) ||
        seconds < 0
    ) {

        return "0:00";

    }


    const minutes = Math.floor(seconds / 60);

    const remainingSeconds =
        Math.floor(seconds % 60);


    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;

}


// ============================================================
// 26. AUDIO PROGRESS
// ============================================================

function updateAudioProgress() {

    const duration = narrationAudio.duration;

    const currentTime = narrationAudio.currentTime;


    if (
        !Number.isFinite(duration) ||
        duration <= 0
    ) {

        return;

    }


    const progress = Math.min(
        currentTime / duration,
        1
    );


    const offset =
        CIRCLE_CIRCUMFERENCE * (1 - progress);


    progressRing.style.strokeDasharray =
        CIRCLE_CIRCUMFERENCE;

    progressRing.style.strokeDashoffset =
        offset;


    currentTimeDisplay.textContent =
        formatTime(currentTime);

    totalDurationDisplay.textContent =
        formatTime(duration);

}


function animateAudioProgress() {

    updateAudioProgress();


    if (
        !narrationAudio.paused &&
        !narrationAudio.ended
    ) {

        progressAnimationFrame =
            requestAnimationFrame(animateAudioProgress);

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


// ============================================================
// 27. AUDIO EVENT LISTENERS
// ============================================================

narrationAudio.addEventListener("loadedmetadata", () => {

    totalDurationDisplay.textContent =
        formatTime(narrationAudio.duration);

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

    narrationStatus.textContent =
        "Narration completed.";

});


narrationAudio.addEventListener("error", () => {

    isNarrationPlaying = false;

    updatePlayButton();

    stopProgressAnimation();


    console.error(
        "Audio file failed:",
        narrationAudio.currentSrc
    );


    narrationStatus.textContent =
        `Audio unavailable for Model ${currentModel} (${currentLanguage.toUpperCase()}).`;

});


narrationAudio.addEventListener("timeupdate", () => {

    updateAudioProgress();

});


// ============================================================
// 28. PLAY / PAUSE BUTTON
// ============================================================

narrationToggle.addEventListener("click", async () => {

    if (narrationAudio.paused) {

        await autoPlayNarration();

    } else {

        narrationAudio.pause();

        narrationStatus.textContent =
            "Narration paused.";

    }

});


// ============================================================
// 29. LANGUAGE SELECTION
// ============================================================

languageSelect.addEventListener("change", () => {

    const selectedLanguage = languageSelect.value;


    if (!AVAILABLE_LANGUAGES.includes(selectedLanguage)) {
        return;
    }


    currentLanguage = selectedLanguage;


    narrationAudio.pause();

    narrationAudio.currentTime = 0;


    const audioID = updateNarration();

    autoPlayNarration(audioID);

});


// ============================================================
// 30. MUTE / UNMUTE
// ============================================================

soundToggle.addEventListener("click", () => {

    isMuted = !isMuted;

    narrationAudio.muted = isMuted;


    soundToggle.textContent =
        isMuted ? "🔇" : "🔊";


    soundToggle.title =
        isMuted
            ? "Unmute narration"
            : "Mute narration";


    soundToggle.setAttribute(
        "aria-label",
        isMuted
            ? "Unmute narration"
            : "Mute narration"
    );

});


// ============================================================
// 31. MODEL BUTTONS
// ============================================================

modelButtons.forEach(button => {

    button.addEventListener("click", () => {

        if (button.disabled) return;


        const selectedModel =
            Number(button.dataset.model);


        loadModel(selectedModel);

    });

});


// ============================================================
// 32. PREVIOUS / NEXT MODEL
// ============================================================

function changeModel(direction) {

    const currentIndex =
        AVAILABLE_MODELS.indexOf(currentModel);


    const nextIndex = (
        currentIndex +
        direction +
        AVAILABLE_MODELS.length
    ) % AVAILABLE_MODELS.length;


    loadModel(AVAILABLE_MODELS[nextIndex]);

}


previousButton.addEventListener("click", () => {

    changeModel(-1);

});


nextButton.addEventListener("click", () => {

    changeModel(1);

});


// ============================================================
// 33. CAMERA VIDEO HELPERS
// ============================================================

function stopCameraTracks() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {

            track.stop();

        });

        cameraStream = null;

    }


    cameraFeed.pause();

    cameraFeed.srcObject = null;

    cameraFeed.style.display = "none";

}


async function refreshVideoDevices() {

    try {

        const devices =
            await navigator.mediaDevices.enumerateDevices();


        videoDevices = devices.filter(device => {

            return device.kind === "videoinput";

        });


        console.log(
            "Available cameras:",
            videoDevices.map(device => device.label)
        );


    } catch (error) {

        console.warn(
            "Could not enumerate cameras:",
            error
        );

        videoDevices = [];

    }

}


// ============================================================
// 34. START WEBCAM FALLBACK
// ============================================================

async function startFallbackCamera(deviceId = null) {

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
    ) {

        cameraMessage.textContent =
            "Camera access requires HTTPS or localhost.";

        return;

    }


    stopCameraTracks();


    cameraMessage.textContent =
        "Starting camera...";


    try {

        const videoConstraints = deviceId
            ? {
                deviceId: {
                    exact: deviceId
                }
            }
            : {
                facingMode: {
                    ideal: currentFacingMode
                }
            };


        cameraStream =
            await navigator.mediaDevices.getUserMedia({

                video: videoConstraints,

                audio: false

            });


        cameraFeed.srcObject = cameraStream;

        await cameraFeed.play();


        cameraIsOn = true;


        const track =
            cameraStream.getVideoTracks()[0];


        const settings =
            track.getSettings();


        activeDeviceId =
            settings.deviceId || null;


        // Show video background.

        cameraFeed.style.display = "block";


        // Find available cameras.

        await refreshVideoDevices();


        // Front/back switching is only available
        // on mobile devices with multiple cameras.

        const canSwitchCamera =
            isMobileDevice &&
            videoDevices.length > 1;


        cameraSwitch.disabled =
            !canSwitchCamera;


        cameraToggle.textContent = "📷";

        cameraToggle.title = "Stop camera";

        cameraToggle.setAttribute(
            "aria-label",
            "Stop camera"
        );


        cameraMessage.textContent =
            "Camera overlay mode. Real-world surface tracking is unavailable on this device.";


        if (placementMessage) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Your device is using camera overlay mode. The model can be viewed over the camera feed, but cannot be anchored to a real surface.";

        }


        console.log(
            "Webcam fallback started:",
            settings
        );


    } catch (error) {

        console.error(
            "Webcam fallback failed:",
            error
        );


        stopCameraTracks();

        cameraIsOn = false;

        cameraSwitch.disabled = true;


        if (error.name === "NotAllowedError") {

            cameraMessage.textContent =
                "Camera permission denied. Allow camera access in your browser.";

        } else if (error.name === "NotFoundError") {

            cameraMessage.textContent =
                "No camera was found on this device.";

        } else if (error.name === "NotReadableError") {

            cameraMessage.textContent =
                "Camera is already being used by another application.";

        } else {

            cameraMessage.textContent =
                "Unable to access camera. Check your camera permissions.";

        }

    }

}


// ============================================================
// 35. STOP WEBCAM
// ============================================================

function stopFallbackCamera() {

    stopCameraTracks();

    cameraIsOn = false;

    activeDeviceId = null;


    cameraToggle.textContent = "📷";

    cameraToggle.title = "Start AR camera";

    cameraToggle.setAttribute(
        "aria-label",
        "Start AR camera"
    );


    cameraSwitch.disabled = true;


    cameraMessage.textContent =
        "Camera is currently off.";


    if (placementMessage) {

        placementMessage.hidden = true;

    }


    console.log("Webcam stopped.");

}


// ============================================================
// 36. SWITCH FRONT / BACK CAMERA
// ============================================================

async function switchCamera() {

    // Never switch cameras during a real WebXR session.

    if (isARActive) {

        cameraMessage.textContent =
            "WebXR AR uses the rear camera. End AR to use camera overlay mode.";

        return;

    }


    if (!cameraIsOn || !isMobileDevice) return;


    await refreshVideoDevices();


    if (videoDevices.length < 2) {

        cameraSwitch.disabled = true;

        return;

    }


    // Toggle requested camera direction.

    currentFacingMode =
        currentFacingMode === "environment"
            ? "user"
            : "environment";


    // Prefer camera labels that identify front/rear cameras.

    const matchingDevice = videoDevices.find(device => {

        const label = device.label.toLowerCase();


        if (currentFacingMode === "user") {

            return /front|user|facetime|selfie/i.test(label);

        }


        return /back|rear|environment|world/i.test(label);

    });


    let nextDevice = matchingDevice;


    // If labels are unavailable, cycle through device IDs.

    if (!nextDevice) {

        const currentIndex =
            videoDevices.findIndex(device => {

                return device.deviceId === activeDeviceId;

            });


        const nextIndex =
            (currentIndex + 1) % videoDevices.length;


        nextDevice = videoDevices[nextIndex];

    }


    if (!nextDevice) return;


    await startFallbackCamera(nextDevice.deviceId);

}


cameraSwitch.addEventListener("click", switchCamera);


// ============================================================
// 37. MOVE MODEL INTO AR MODE
// ============================================================

function prepareModelForAR() {

    hasPlacedModel = false;

    placementGroup.visible = false;

    reticle.visible = false;


    if (!currentModelObject) return;


    // Move the current model into the AR placement group.

    scene.remove(currentModelObject);

    currentModelObject.position.set(0, 0, 0);


    currentModelObject.scale.setScalar(
        AR_MODEL_SIZE / currentModelDimension
    );


    placementGroup.add(currentModelObject);

    placementGroup.visible = false;

}


// ============================================================
// 38. RESTORE MODEL TO DESKTOP VIEWER
// ============================================================

function restoreModelFromAR() {

    reticle.visible = false;

    placementGroup.visible = false;

    hasPlacedModel = false;


    if (!currentModelObject) return;


    placementGroup.remove(currentModelObject);

    currentModelObject.position.set(
    MODEL_OFFSET_X,
    MODEL_OFFSET_Y,
    MODEL_OFFSET_Z
);

    currentModelObject.scale.setScalar(
        MODEL_SIZE / currentModelDimension
    );


    scene.add(currentModelObject);


    resetCamera();

}


// ============================================================
// 39. PLACE MODEL ON REAL-WORLD SURFACE
// ============================================================

function placeModelOnSurface() {

    if (!reticle.visible) return;


    // Read detected surface position.

    placementGroup.position.setFromMatrixPosition(
        reticle.matrix
    );


    // Read detected surface orientation.

    placementGroup.quaternion.setFromRotationMatrix(
        reticle.matrix
    );


    placementGroup.visible = true;

    hasPlacedModel = true;


    console.log(
        "3D model placed on detected surface."
    );


    if (placementMessage) {

        placementMessage.hidden = false;

        placementMessage.textContent =
            "Model placed! Move around to view it from different angles. Tap another surface to reposition.";

    }

}


// ============================================================
// 40. UPDATE AR SURFACE DETECTION
// ============================================================

function updateHitTest(frame) {

    if (
        !isARActive ||
        !hitTestSource ||
        !localReferenceSpace
    ) {

        return;

    }


    const hitTestResults =
        frame.getHitTestResults(hitTestSource);


    if (hitTestResults.length > 0) {

        const hit = hitTestResults[0];

        const pose =
            hit.getPose(localReferenceSpace);


        if (pose) {

            reticle.visible = true;

            reticle.matrix.fromArray(
                pose.transform.matrix
            );

        }


        if (placementMessage) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Surface detected! Tap the screen to place your 3D model.";

        }

    } else {

        reticle.visible = false;


        if (placementMessage) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Move your phone slowly to find a flat surface.";

        }

    }

}


// ============================================================
// 41. START REAL WEBXR AR
// ============================================================

async function startARSession() {

    if (!navigator.xr) {

        throw new Error(
            "WebXR is not supported on this device."
        );

    }


    const supported =
        await navigator.xr.isSessionSupported("immersive-ar");


    if (!supported) {

        throw new Error(
            "Immersive AR is not supported."
        );

    }


    // Request real-world AR and surface hit testing.

    const session =
        await navigator.xr.requestSession(
            "immersive-ar",
            {

                requiredFeatures: [
                    "hit-test"
                ],

                optionalFeatures: [
                    "dom-overlay"
                ],

                domOverlay: {
                    root: container
                }

            }
        );


    arSession = session;


    // Stop webcam fallback if it was running.

    stopCameraTracks();


    // Hide webcam.

    cameraFeed.style.display = "none";


    // Set up WebXR.

    renderer.xr.setReferenceSpaceType("local");

    await renderer.xr.setSession(session);


    isARActive = true;

    cameraIsOn = true;


    // Move model into AR placement group.

    prepareModelForAR();


    // Reset desktop orbit controls.

    controls.enabled = false;


    // Get reference spaces.

    localReferenceSpace =
        await session.requestReferenceSpace("local");


    viewerSpace =
        await session.requestReferenceSpace("viewer");


    // Request hit testing.

    hitTestSource =
        await session.requestHitTestSource({

            space: viewerSpace

        });


    // Tap screen to place or reposition model.

    session.addEventListener(
        "select",
        placeModelOnSurface
    );


    // UI

    cameraToggle.textContent = "✕";

    cameraToggle.title = "Exit AR";

    cameraToggle.setAttribute(
        "aria-label",
        "Exit AR"
    );


    cameraSwitch.disabled = true;


    cameraMessage.textContent =
        "Real-world AR is active.";


    if (placementMessage) {

        placementMessage.hidden = false;

        placementMessage.textContent =
            "Move your phone slowly to find a surface. Tap to place your 3D model.";

    }


    console.log("WebXR AR session started.");


    // Handle session ending.

    session.addEventListener(
        "end",
        onARSessionEnd,
        { once: true }
    );

}


// ============================================================
// 42. END WEBXR AR
// ============================================================

async function stopARSession() {

    if (!arSession) return;


    try {

        await arSession.end();

    } catch (error) {

        console.warn(
            "Could not end AR session:",
            error
        );

    }

}


// ============================================================
// 43. AR SESSION ENDED
// ============================================================

function onARSessionEnd() {

    console.log("WebXR AR session ended.");


    if (hitTestSource) {

        hitTestSource.cancel();

        hitTestSource = null;

    }


    viewerSpace = null;

    localReferenceSpace = null;

    arSession = null;


    isARActive = false;

    cameraIsOn = false;


    restoreModelFromAR();


    controls.enabled = true;


    cameraToggle.textContent = "📷";

    cameraToggle.title = "Start AR camera";

    cameraToggle.setAttribute(
        "aria-label",
        "Start AR camera"
    );


    cameraSwitch.disabled = true;


    cameraMessage.textContent =
        "AR session ended.";


    if (placementMessage) {

        placementMessage.hidden = true;

    }

}


// ============================================================
// 44. START AR OR WEBCAM FALLBACK
// ============================================================

async function startExperience() {

    // First attempt real-world WebXR AR.

    if (navigator.xr) {

        try {

            await startARSession();

            return;

        } catch (error) {

            console.warn(
                "WebXR unavailable. Switching to webcam fallback:",
                error
            );

        }

    }


    // If WebXR is unsupported, use normal camera.

    isARActive = false;

    controls.enabled = true;


    await startFallbackCamera();

}


// ============================================================
// 45. CAMERA / AR BUTTON
// ============================================================

cameraToggle.addEventListener("click", async () => {

    // If real AR is active, exit AR.

    if (isARActive) {

        await stopARSession();

        return;

    }


    // If fallback camera is active, stop it.

    if (cameraIsOn) {

        stopFallbackCamera();

        return;

    }


    // A user gesture can help unlock audio playback.

    autoPlayNarration();


    // Start real AR or fallback camera.

    await startExperience();

});


// ============================================================
// 46. RESPONSIVE VIEWER
// ============================================================

function resizeViewer() {

    const width = container.clientWidth;

    const height = container.clientHeight;


    if (!width || !height) return;


    camera.aspect = width / height;

    camera.updateProjectionMatrix();


    renderer.setSize(width, height);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

}


window.addEventListener("resize", resizeViewer);


// ============================================================
// 47. ANIMATION LOOP
// ============================================================

const clock = new THREE.Clock();


function animate(time, frame) {

    const delta = clock.getDelta();


    // Update GLB animations.

    if (currentMixer) {

        currentMixer.update(delta);

    }


    // Update real-world surface detection.

    if (isARActive && frame) {

        updateHitTest(frame);

    }


    // Orbit controls only outside real AR.

    if (!isARActive) {

        controls.update();

    }


    // Render scene.

    renderer.render(scene, camera);

}


// Use Three.js animation loop for both normal viewer and WebXR.

renderer.setAnimationLoop(animate);


// ============================================================
// 48. CLEAN UP
// ============================================================

window.addEventListener("beforeunload", () => {

    stopCameraTracks();

    narrationAudio.pause();

    cancelAnimationFrame(progressAnimationFrame);

    if (hitTestSource) {

        hitTestSource.cancel();

    }

});


// ============================================================
// 49. INITIALIZE VIEWER
// ============================================================

languageSelect.value = currentLanguage;

narrationAudio.muted = isMuted;


progressRing.style.strokeDasharray =
    CIRCLE_CIRCUMFERENCE;


resetAudioProgress();

updateModelSelection();

updatePlayButton();

resizeViewer();


cameraSwitch.disabled = true;

cameraFeed.style.display = "none";

cameraMessage.textContent =
    "Camera is currently off.";


if (placementMessage) {

    placementMessage.hidden = true;

}


// Load first model.

loadModel(1);
