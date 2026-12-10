
/* ============================================================
   KINOINGAN & SUMINUNDU
   3D MODEL VIEWER + REAL-WORLD AUGMENTED REALITY

   Three.js + GLTFLoader + OrbitControls + WebXR Hit Testing

   ANDROID:
   Real-world AR with surface detection and model placement.

   LAPTOP / UNSUPPORTED DEVICES:
   Webcam overlay with normal 3D viewer controls.
============================================================ */


/* ============================================================
   1. IMPORTS
============================================================ */

import * as THREE from "three";

import { GLTFLoader } from
    "three/addons/loaders/GLTFLoader.js";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";


/* ============================================================
   2. CONFIGURATION
============================================================ */

const TOTAL_MODELS = 12;

const AVAILABLE_MODELS = [1, 2, 3, 6, 9, 11];

const AVAILABLE_LANGUAGES = ["en", "bm", "dusun"];

// Desktop viewer
const MODEL_SIZE = 3;

// Real-world AR size (metres)
const AR_MODEL_SIZE = 0.5;

// Desktop model positioning
const MODEL_OFFSETS = {

    1: { x: 0.15, y: -0.95, z: 0.00 },
    2: { x: 0.15, y: -0.95, z: 0.00 },
    3: { x: 0.15, y: -0.95, z: 0.00 },

    6: { x: -0.05, y: -0.98, z: 0.00 },
    9: { x: -0.05, y: -0.98, z: 0.00 },
    11: { x: -0.12, y: -0.98, z: 0.00 }

};

const CIRCLE_RADIUS = 45;

const CIRCLE_CIRCUMFERENCE =
    2 * Math.PI * CIRCLE_RADIUS;


/* ============================================================
   3. VIEWER STATE
============================================================ */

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


/* ============================================================
   4. CAMERA AND AR STATE
============================================================ */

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

let lastHitTestLog = 0;


/* ============================================================
   5. HTML ELEMENTS
============================================================ */

const container =
    document.getElementById("model-container");

const loadingMessage =
    document.getElementById("loading-message");

const currentModelNumber =
    document.getElementById("current-model-number");

const totalModelNumber =
    document.getElementById("total-model-number");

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

// Camera elements

const cameraFeed =
    document.getElementById("camera-feed");

const cameraToggle =
    document.getElementById("camera-toggle");

const cameraMessage =
    document.getElementById("camera-message");

const placementMessage =
    document.getElementById("placement-message");


/* ============================================================
   6. CHECK REQUIRED ELEMENTS
============================================================ */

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

    throw new Error(
        "A required HTML element is missing. Check your HTML IDs."
    );

}


/* ============================================================
   7. MODEL BUTTON AVAILABILITY
============================================================ */

modelButtons.forEach(button => {

    const modelID = Number(button.dataset.model);

    button.disabled =
        !AVAILABLE_MODELS.includes(modelID);

});


/* ============================================================
   8. THREE.JS SCENE
============================================================ */

const scene = new THREE.Scene();


/* CAMERA */

const camera = new THREE.PerspectiveCamera(

    45,

    container.clientWidth / container.clientHeight,

    0.01,

    1000

);

camera.position.set(0, 0.3, 4.5);


/* RENDERER */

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

renderer.outputColorSpace =
    THREE.SRGBColorSpace;

renderer.setClearColor(0x000000, 0);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type =
    THREE.PCFSoftShadowMap;

// Enable WebXR

renderer.xr.enabled = true;

// Canvas layout

renderer.domElement.style.position = "absolute";

renderer.domElement.style.inset = "0";

renderer.domElement.style.width = "100%";

renderer.domElement.style.height = "100%";

renderer.domElement.style.zIndex = "1";

renderer.domElement.style.touchAction = "none";

container.appendChild(renderer.domElement);


/* ============================================================
   9. WEBCAM VIDEO LAYOUT
============================================================ */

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


/* ============================================================
   10. ORBIT CONTROLS
============================================================ */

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


/* ============================================================
   11. LIGHTING
============================================================ */

scene.add(

    new THREE.AmbientLight(
        0xffffff,
        1.5
    )

);


const directionalLight =
    new THREE.DirectionalLight(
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


/* ============================================================
   12. AR PLACEMENT GROUP
============================================================ */

// The group receives the real-world surface position.

const placementGroup = new THREE.Group();

placementGroup.visible = false;

scene.add(placementGroup);


/* ============================================================
   13. AR RETICLE
============================================================ */

// Gold ring displayed when a surface is detected.

const reticleGeometry = new THREE.RingGeometry(

    0.07,

    0.10,

    48

);

reticleGeometry.rotateX(-Math.PI / 2);


const reticleMaterial =
    new THREE.MeshBasicMaterial({

        color: 0xd9b46a,

        side: THREE.DoubleSide,

        depthTest: false

    });


const reticle = new THREE.Mesh(

    reticleGeometry,

    reticleMaterial

);

reticle.matrixAutoUpdate = false;

reticle.renderOrder = 10;

reticle.visible = false;

scene.add(reticle);


/* ============================================================
   14. GLTF LOADER
============================================================ */

const loader = new GLTFLoader();


/* ============================================================
   15. MODEL SELECTION
============================================================ */

function updateModelSelection() {

    if (currentModelNumber) {

        currentModelNumber.textContent =
            String(currentModel).padStart(2, "0");

    }

    if (totalModelNumber) {

        totalModelNumber.textContent =
            String(TOTAL_MODELS).padStart(2, "0");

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


/* ============================================================
   16. RESET DESKTOP CAMERA
============================================================ */

function resetCamera() {

    camera.position.set(0, 0.3, 4.5);

    controls.target.set(0, 0, 0);

    controls.update();

}


/* ============================================================
   17. DISPOSE MODEL RESOURCES
============================================================ */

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


/* ============================================================
   18. REMOVE CURRENT MODEL
============================================================ */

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


/* ============================================================
   19. CENTER AND SCALE MODEL
============================================================ */

function positionModel(model) {

    model.updateMatrixWorld(true);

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


    if (
        !Number.isFinite(currentModelDimension) ||
        currentModelDimension <= 0
    ) {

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


    // Use the correct scale for the current mode.

    const targetSize = isARActive

        ? AR_MODEL_SIZE

        : MODEL_SIZE;


    wrapper.scale.setScalar(

        targetSize / currentModelDimension

    );


    wrapper.position.set(0, 0, 0);


    return wrapper;

}


/* ============================================================
   20. AUDIO PROGRESS RESET
============================================================ */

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


/* ============================================================
   21. UPDATE PLAY BUTTON
============================================================ */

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


/* ============================================================
   22. UPDATE NARRATION SOURCE
============================================================ */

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


/* ============================================================
   23. PLAY NARRATION
============================================================ */

async function autoPlayNarration(

    audioID = audioRequestNumber

) {

    if (audioID !== audioRequestNumber) return;

    try {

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
            "Narration playback failed:",
            error
        );

        isNarrationPlaying = false;

        if (error.name === "NotAllowedError") {

            narrationStatus.textContent =
                "Press play to hear the narration.";

        } else {

            narrationStatus.textContent =
                "Unable to play narration. Check the audio file.";

        }

    }

    updatePlayButton();

}


/* ============================================================
   24. LOAD 3D MODEL
============================================================ */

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


    // Remove previous model.

    removeCurrentModel();


    // Reset AR placement for a new model.

    if (isARActive) {

        hasPlacedModel = false;

        placementGroup.visible = false;

        reticle.visible = false;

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

    loadingMessage.textContent =
        `Loading Model ${String(currentModel).padStart(2, "0")}...`;


    const modelPath =
        `assets/models/${currentModel}.glb`;


    console.log("Loading model:", modelPath);


    try {

        const gltf =
            await loader.loadAsync(modelPath);


        // Prevent outdated models from replacing newer ones.

        if (requestID !== loadRequestNumber) {

            disposeModelScene(gltf.scene);

            return;

        }


        const model = gltf.scene;


        // Center and scale.

        const wrapper = positionModel(model);

        currentModelObject = wrapper;


        // IMPORTANT:
        // Always attach the model to the correct group.

        if (isARActive) {

            wrapper.scale.setScalar(
                AR_MODEL_SIZE / currentModelDimension
            );

            placementGroup.add(wrapper);

            // Keep hidden until the user places it.

            placementGroup.visible = hasPlacedModel;

        } else {

            const offset =
                MODEL_OFFSETS[currentModel] || {
                    x: 0,
                    y: -0.35,
                    z: 0
                };

            wrapper.position.set(
                offset.x,
                offset.y,
                offset.z
            );

            scene.add(wrapper);

        }


        // Load GLB animations.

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


        if (isARActive && !hasPlacedModel) {

            if (placementMessage) {

                placementMessage.textContent =
                    "Model ready! Scan for a surface to place it.";

            }

        }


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


/* ============================================================
   25. FORMAT AUDIO TIME
============================================================ */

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


/* ============================================================
   26. AUDIO PROGRESS
============================================================ */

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


/* ============================================================
   27. AUDIO EVENT LISTENERS
============================================================ */

narrationAudio.addEventListener(
    "loadedmetadata",
    () => {

        totalDurationDisplay.textContent =
            formatTime(narrationAudio.duration);

        updateAudioProgress();

    }
);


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


narrationAudio.addEventListener(
    "timeupdate",
    updateAudioProgress
);


/* ============================================================
   28. PLAY / PAUSE BUTTON
============================================================ */

narrationToggle.addEventListener(
    "click",
    async () => {

        if (narrationAudio.paused) {

            await autoPlayNarration();

        } else {

            narrationAudio.pause();

            narrationStatus.textContent =
                "Narration paused.";

        }

    }
);


/* ============================================================
   29. LANGUAGE SELECTION
============================================================ */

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


/* ============================================================
   30. MUTE / UNMUTE
============================================================ */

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


/* ============================================================
   31. MODEL BUTTONS
============================================================ */

modelButtons.forEach(button => {

    button.addEventListener("click", () => {

        if (button.disabled) return;

        const selectedModel =
            Number(button.dataset.model);

        loadModel(selectedModel);

    });

});


/* ============================================================
   32. PREVIOUS / NEXT MODEL
============================================================ */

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


/* ============================================================
   33. CAMERA VIDEO HELPERS
============================================================ */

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


/* ============================================================
   34. START WEBCAM FALLBACK
============================================================ */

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


        cameraFeed.style.display = "block";

        await refreshVideoDevices();


        cameraToggle.textContent = "📷";

        cameraToggle.title = "Stop camera";

        cameraToggle.setAttribute(
            "aria-label",
            "Stop camera"
        );


        cameraMessage.textContent =
            "Webcam overlay mode. Real-world surface tracking is unavailable.";

        if (placementMessage) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Your 3D model is displayed over the camera feed. Surface anchoring is unavailable in this mode.";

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

        if (error.name === "NotAllowedError") {

            cameraMessage.textContent =
                "Camera permission denied. Allow camera access.";

        } else if (error.name === "NotFoundError") {

            cameraMessage.textContent =
                "No camera was found.";

        } else if (error.name === "NotReadableError") {

            cameraMessage.textContent =
                "Camera is already being used by another application.";

        } else {

            cameraMessage.textContent =
                "Unable to access camera.";

        }

    }

}


/* ============================================================
   35. STOP WEBCAM
============================================================ */

function stopFallbackCamera() {

    stopCameraTracks();

    cameraIsOn = false;

    activeDeviceId = null;

    cameraToggle.textContent = "📷";

    cameraToggle.title = "Start camera";

    cameraToggle.setAttribute(
        "aria-label",
        "Start camera"
    );

    cameraMessage.textContent =
        "Camera is currently off.";

    if (placementMessage) {

        placementMessage.hidden = true;

    }

    console.log("Webcam stopped.");

}


/* ============================================================
   36. MOVE MODEL INTO AR
============================================================ */

function prepareModelForAR() {

    hasPlacedModel = false;

    placementGroup.visible = false;

    reticle.visible = false;

    if (!currentModelObject) {

        console.warn(
            "Model is still loading. It will enter AR when ready."
        );

        return;

    }

    // Remove from desktop scene.

    scene.remove(currentModelObject);

    // Reset local position.

    currentModelObject.position.set(0, 0, 0);

    // Apply AR scale.

    currentModelObject.scale.setScalar(

        AR_MODEL_SIZE / currentModelDimension

    );

    // Attach to AR group.

    placementGroup.add(currentModelObject);

    placementGroup.visible = false;

    console.log("Model prepared for AR.");

}


/* ============================================================
   37. RESTORE MODEL TO DESKTOP
============================================================ */

function restoreModelFromAR() {

    reticle.visible = false;

    placementGroup.visible = false;

    hasPlacedModel = false;

    if (!currentModelObject) return;

    placementGroup.remove(currentModelObject);

    const offset =
        MODEL_OFFSETS[currentModel] || {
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


/* ============================================================
   38. PLACE MODEL ON DETECTED SURFACE
============================================================ */

function placeModelOnSurface() {

    if (!isARActive) return;

    if (!reticle.visible) {

        console.warn(
            "Placement failed: No detected surface."
        );

        if (placementMessage) {

            placementMessage.textContent =
                "No surface detected. Move your phone slowly.";

        }

        return;

    }

    if (!currentModelObject) {

        console.warn(
            "Placement failed: Model is not loaded."
        );

        return;

    }

    // Copy the detected surface position.

    const surfaceMatrix = reticle.matrix;

    placementGroup.position.setFromMatrixPosition(
        surfaceMatrix
    );

    // Copy detected surface orientation.

    const rotationMatrix =
        new THREE.Matrix4().extractRotation(
            surfaceMatrix
        );

    placementGroup.quaternion.setFromRotationMatrix(
        rotationMatrix
    );

    // Show model.

    placementGroup.visible = true;

    hasPlacedModel = true;

    console.log(
        "MODEL SUCCESSFULLY PLACED ON REAL-WORLD SURFACE."
    );

    if (placementMessage) {

        placementMessage.hidden = false;

        placementMessage.textContent =
            "Model placed! Tap another detected surface to reposition.";

    }

}


/* ============================================================
   39. UPDATE SURFACE DETECTION
============================================================ */

function updateHitTest(frame) {

    if (
        !isARActive ||
        !hitTestSource ||
        !localReferenceSpace
    ) {

        reticle.visible = false;

        return;

    }

    // Check if this is a valid XR frame.

    if (typeof frame.getHitTestResults !== "function") {

        return;

    }

    const hitTestResults =
        frame.getHitTestResults(hitTestSource);


    if (hitTestResults.length > 0) {

        const hit = hitTestResults[0];

        const pose =
            hit.getPose(localReferenceSpace);

        if (!pose) {

            reticle.visible = false;

            return;

        }

        // Apply detected surface transform.

        reticle.matrix.fromArray(
            pose.transform.matrix
        );

        reticle.matrixWorldNeedsUpdate = true;

        reticle.visible = true;


        // Update instructions only before placement.

        if (
            placementMessage &&
            !hasPlacedModel
        ) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Surface detected! Tap the screen to place your model.";

        }


        // Debug: confirm that tracking is working.

        if (Date.now() - lastHitTestLog > 2000) {

            console.log(
                "AR SURFACE DETECTED:",
                hitTestResults.length
            );

            lastHitTestLog = Date.now();

        }

    } else {

        reticle.visible = false;

        if (
            placementMessage &&
            !hasPlacedModel
        ) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Move your phone slowly to find a flat surface.";

        }

    }

}


/* ============================================================
   40. START REAL WEBXR AR
============================================================ */

async function startARSession() {

    if (!navigator.xr) {

        throw new Error(
            "WebXR is unavailable in this browser."
        );

    }

    // IMPORTANT:
    // Do not await isSessionSupported() before requestSession.
    // Request the session directly from the button interaction.

    renderer.xr.enabled = true;

    renderer.xr.setReferenceSpaceType("local");


    let session = null;

    try {

        // Request AR session.

        session = await navigator.xr.requestSession(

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

        // Register cleanup immediately.

        session.addEventListener(

            "end",

            onARSessionEnd,

            { once: true }

        );


        // Stop webcam if necessary.

        stopCameraTracks();

        cameraFeed.style.display = "none";


        // Connect Three.js to WebXR.

        await renderer.xr.setSession(session);


        // Get the exact reference space used by Three.js.

        localReferenceSpace =
            renderer.xr.getReferenceSpace();


        // Fallback if Three.js does not return it.

        if (!localReferenceSpace) {

            localReferenceSpace =
                await session.requestReferenceSpace("local");

        }


        if (!localReferenceSpace) {

            throw new Error(
                "Unable to obtain the AR reference space."
            );

        }


        // Request viewer space.

        viewerSpace =
            await session.requestReferenceSpace("viewer");


        // Create hit-test source.

        hitTestSource =
            await session.requestHitTestSource({

                space: viewerSpace

            });


        if (!hitTestSource) {

            throw new Error(
                "Unable to initialize surface detection."
            );

        }


        // Activate AR only after hit testing is initialized.

        isARActive = true;

        cameraIsOn = true;

        hasPlacedModel = false;


        // Move the existing model into the AR group.

        prepareModelForAR();


        // Disable OrbitControls.

        controls.enabled = false;


        // Reset reticle.

        reticle.visible = false;


        // Register tap-to-place interaction.

        session.addEventListener(

            "select",

            placeModelOnSurface

        );


        // Update camera button.

        cameraToggle.textContent = "✕";

        cameraToggle.title = "Exit AR";

        cameraToggle.setAttribute(
            "aria-label",
            "Exit AR"
        );


        cameraMessage.textContent =
            "Real-world AR is active.";


        if (placementMessage) {

            placementMessage.hidden = false;

            placementMessage.textContent =
                "Move your phone slowly to find a flat surface.";

        }


        console.log(
            "WEBXR AR SESSION STARTED SUCCESSFULLY."
        );

        console.log(
            "SURFACE HIT TESTING INITIALIZED."
        );

        console.log(
            "Model ready:",
            Boolean(currentModelObject)
        );


    } catch (error) {

        console.error(
            "AR STARTUP ERROR:",
            error
        );


        // End incomplete AR session.

        if (session) {

            try {

                await session.end();

            } catch (endError) {

                console.warn(
                    "AR cleanup error:",
                    endError
                );

            }

        }


        // Reset state.

        arSession = null;

        hitTestSource = null;

        viewerSpace = null;

        localReferenceSpace = null;

        isARActive = false;

        cameraIsOn = false;

        hasPlacedModel = false;

        reticle.visible = false;

        placementGroup.visible = false;

        controls.enabled = true;


        throw error;

    }

}


/* ============================================================
   41. STOP WEBXR AR
============================================================ */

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


/* ============================================================
   42. AR SESSION ENDED
============================================================ */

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

    hasPlacedModel = false;

    reticle.visible = false;

    placementGroup.visible = false;


    // Restore desktop model.

    restoreModelFromAR();


    // Restore OrbitControls.

    controls.enabled = true;


    // Restore camera button.

    cameraToggle.textContent = "📷";

    cameraToggle.title = "Start AR camera";

    cameraToggle.setAttribute(
        "aria-label",
        "Start AR camera"
    );


    cameraMessage.textContent =
        "AR session ended.";

    if (placementMessage) {

        placementMessage.hidden = true;

    }

    console.log(
        "Desktop viewer restored."
    );

}


/* ============================================================
   43. START AR OR WEBCAM FALLBACK
============================================================ */

async function startExperience() {

    cameraMessage.textContent =
        "Starting augmented reality...";


    try {

        // Try real AR first.

        await startARSession();

        return;

    } catch (error) {

        console.warn(
            "Real AR unavailable:",
            error
        );

        const reason =
            error.message || "Unknown AR error";


        // Reset AR state.

        isARActive = false;

        controls.enabled = true;

        restoreModelFromAR();


        // Start webcam fallback.

        await startFallbackCamera();


        if (cameraIsOn) {

            cameraMessage.textContent =
                "Webcam overlay active. AR unavailable: " +
                reason;

            if (placementMessage) {

                placementMessage.hidden = false;

                placementMessage.textContent =
                    "Real-world surface placement is unavailable in webcam mode.";

            }

        }

    }

}


/* ============================================================
   44. CAMERA / AR BUTTON
============================================================ */

cameraToggle.addEventListener(
    "click",
    async () => {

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

        autoPlayNarration();


        // Start AR or fallback.

        await startExperience();

    }
);


/* ============================================================
   45. RESPONSIVE VIEWER
============================================================ */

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

window.addEventListener(
    "resize",
    resizeViewer
);


/* ============================================================
   46. ANIMATION LOOP
============================================================ */

const clock = new THREE.Clock();


function animate(time, frame) {

    const delta = clock.getDelta();


    // Update model animations.

    if (currentMixer) {

        currentMixer.update(delta);

    }


    // Update AR hit testing.

    if (isARActive && frame) {

        updateHitTest(frame);

    }


    // Update desktop OrbitControls.

    if (!isARActive) {

        controls.update();

    }


    // Render scene.

    renderer.render(scene, camera);

}


// Use Three.js animation loop for desktop and AR.

renderer.setAnimationLoop(animate);


/* ============================================================
   47. CLEANUP
============================================================ */

window.addEventListener(
    "beforeunload",
    () => {

        stopCameraTracks();

        narrationAudio.pause();

        cancelAnimationFrame(
            progressAnimationFrame
        );

        if (hitTestSource) {

            hitTestSource.cancel();

        }

    }
);


/* ============================================================
   48. INITIALIZE VIEWER
============================================================ */

languageSelect.value = currentLanguage;

narrationAudio.muted = isMuted;

progressRing.style.strokeDasharray =
    CIRCLE_CIRCUMFERENCE;

resetAudioProgress();

updateModelSelection();

updatePlayButton();

resizeViewer();

cameraFeed.style.display = "none";

cameraMessage.textContent =
    "Camera is currently off.";

if (placementMessage) {

    placementMessage.hidden = true;

}


// Load first available model.

loadModel(1);

console.log(
    "Kinoingan & Suminundu 3D viewer initialized."
);
