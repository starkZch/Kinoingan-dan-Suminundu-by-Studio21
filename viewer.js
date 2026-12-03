
// ============================================================
// KINOINGAN & SUMINUNDU
// FULLSCREEN 3D MODEL VIEWER
// Three.js + GLTFLoader + OrbitControls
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

const MODEL_VERTICAL_OFFSET = 0.25;

const MODEL_SIZE = 3;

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

let isMuted = false;

let isNarrationPlaying = false;

let loadRequestNumber = 0;

let progressAnimationFrame = null;


// ============================================================
// 4. HTML ELEMENTS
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


// AUDIO PROGRESS ELEMENTS

const progressRing =
    document.querySelector(".progress-ring-fill");

const currentTimeDisplay =
    document.getElementById("current-time");

const totalDurationDisplay =
    document.getElementById("total-duration");

const playIcon =
    document.getElementById("play-icon");


// ============================================================
// 5. CHECK HTML ELEMENTS
// ============================================================

if (
    !container ||
    !loadingMessage ||
    !modelNumber ||
    !languageSelect ||
    !soundToggle ||
    !narrationToggle ||
    !narrationAudio ||
    !narrationStatus ||
    !previousButton ||
    !nextButton ||
    !progressRing ||
    !currentTimeDisplay ||
    !totalDurationDisplay ||
    !playIcon
) {

    throw new Error(
        "Viewer HTML elements are missing. Please check View.html."
    );

}


// ============================================================
// 6. THREE.JS SCENE
// ============================================================

const scene = new THREE.Scene();


// CAMERA

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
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
    window.innerWidth,
    window.innerHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.setClearColor(0x000000, 0);

container.appendChild(renderer.domElement);


// ============================================================
// 7. ORBIT CONTROLS
// ============================================================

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


// ============================================================
// 8. LIGHTING
// ============================================================

const ambientLight = new THREE.AmbientLight(
    0xffffff,
    1.5
);

scene.add(ambientLight);


const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
);

directionalLight.position.set(5, 8, 5);

scene.add(directionalLight);


const hemisphereLight = new THREE.HemisphereLight(
    0xf4ead8,
    0x765b43,
    1
);

scene.add(hemisphereLight);


// ============================================================
// 9. GLTF MODEL LOADER
// ============================================================

const loader = new GLTFLoader();


// ============================================================
// 10. UPDATE MODEL INFORMATION
// ============================================================

function updateModelSelection() {

    modelNumber.textContent =
        `MODEL ${String(currentModel).padStart(2, "0")} / ${TOTAL_MODELS}`;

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
// 11. RESET CAMERA
// ============================================================

function resetCamera() {

    camera.position.set(0, 0.3, 4.5);

    controls.target.set(0, 0, 0);

    controls.update();

}


// ============================================================
// 12. REMOVE PREVIOUS MODEL
// ============================================================

function removeCurrentModel() {

    if (currentMixer) {

        currentMixer.stopAllAction();

        currentMixer = null;

    }


    if (currentModelObject) {

        scene.remove(currentModelObject);

        currentModelObject.traverse(object => {

            if (object.isMesh) {

                object.geometry.dispose();

                if (Array.isArray(object.material)) {

                    object.material.forEach(material => {
                        material.dispose();
                    });

                } else if (object.material) {

                    object.material.dispose();

                }

            }

        });

        currentModelObject = null;

    }

}


// ============================================================
// 13. POSITION AND SCALE MODEL
// ============================================================

function positionModel(model) {

    const boundingBox =
        new THREE.Box3().setFromObject(model);

    const center =
        boundingBox.getCenter(new THREE.Vector3());

    const size =
        boundingBox.getSize(new THREE.Vector3());


    // CENTER MODEL

    model.position.sub(center);


    // FIND LARGEST DIMENSION

    const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
    );


    // CREATE WRAPPER

    const modelWrapper = new THREE.Group();

    modelWrapper.add(model);


    // SCALE MODEL

    if (maxDimension > 0) {

        const scale = MODEL_SIZE / maxDimension;

        modelWrapper.scale.setScalar(scale);

    }


    // MOVE MODEL UPWARDS

    modelWrapper.position.y = MODEL_VERTICAL_OFFSET;


    return modelWrapper;

}


// ============================================================
// 14. LOAD 3D MODEL
// ============================================================

async function loadModel(modelNumberValue) {

    if (!AVAILABLE_MODELS.includes(modelNumberValue)) {
        return;
    }


    currentModel = modelNumberValue;

    const requestID = ++loadRequestNumber;


    // UPDATE MODEL INFORMATION

    updateModelSelection();


    // REMOVE PREVIOUS MODEL

    removeCurrentModel();


    // STOP PREVIOUS NARRATION

    narrationAudio.pause();

    narrationAudio.currentTime = 0;

    isNarrationPlaying = false;

    updatePlayButton();

    resetAudioProgress();


    // RESET CAMERA

    resetCamera();


    // LOADING MESSAGE

    loadingMessage.style.display = "block";

    loadingMessage.textContent =
        "Loading 3D Model...";

    narrationStatus.textContent =
        "Please wait while the model loads.";


    // UPDATE AUDIO SOURCE

    updateNarration();


    // MODEL PATH

    const modelPath =
        `assets/models/${currentModel}.glb`;


    try {

        const gltf = await loader.loadAsync(modelPath);


        // IGNORE OLD REQUESTS

        if (requestID !== loadRequestNumber) {
            return;
        }


        const model = gltf.scene;


        // POSITION MODEL

        const modelWrapper = positionModel(model);

        scene.add(modelWrapper);

        currentModelObject = modelWrapper;


        // ================================================
        // GLB ANIMATIONS
        // ================================================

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


        // HIDE LOADING MESSAGE

        loadingMessage.style.display = "none";


        // ================================================
        // AUTO PLAY NARRATION
        // ================================================

        await autoPlayNarration(requestID);


    } catch (error) {

        if (requestID !== loadRequestNumber) {
            return;
        }

        console.error(
            "3D model loading error:",
            error
        );

        loadingMessage.style.display = "block";

        loadingMessage.textContent =
            "Unable to load this 3D model.";

        narrationStatus.textContent =
            `Unable to load model ${currentModel}. Please check the file.`;

    }

}


// ============================================================
// 15. UPDATE NARRATION SOURCE
// ============================================================

function updateNarration() {

    const audioPath =
        `assets/audio/sound/${currentLanguage}/${currentModel}.mp3`;

    narrationAudio.src = audioPath;

    narrationAudio.load();

    resetAudioProgress();

}


// ============================================================
// 16. AUTO PLAY NARRATION
// ============================================================

async function autoPlayNarration(requestID = loadRequestNumber) {

    try {

        narrationAudio.currentTime = 0;

        await narrationAudio.play();


        // Do not update the interface for an old request
        if (requestID !== loadRequestNumber) {
            return;
        }


        isNarrationPlaying = true;

        narrationStatus.textContent =
            "Narration is playing automatically.";


    } catch (error) {

        if (requestID !== loadRequestNumber) {
            return;
        }

        console.warn(
            "Auto-play was blocked or unavailable:",
            error
        );

        isNarrationPlaying = false;

        narrationStatus.textContent =
            "Press play to start the narration.";

    }

    updatePlayButton();

}


// ============================================================
// 17. UPDATE PLAY BUTTON
// ============================================================

function updatePlayButton() {

    playIcon.innerHTML =
        isNarrationPlaying
            ? "&#10074;&#10074;"
            : "&#9654;";

    narrationToggle.setAttribute(
        "aria-label",
        isNarrationPlaying
            ? "Pause narration"
            : "Play narration"
    );

}


// ============================================================
// 18. FORMAT AUDIO TIME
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
// 19. RESET AUDIO PROGRESS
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
// 20. UPDATE AUDIO PROGRESS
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


    // UPDATE RING

    progressRing.style.strokeDasharray =
        CIRCLE_CIRCUMFERENCE;

    progressRing.style.strokeDashoffset =
        offset;


    // UPDATE TIME

    currentTimeDisplay.textContent =
        formatTime(currentTime);

    totalDurationDisplay.textContent =
        formatTime(duration);

}


// ============================================================
// 21. SMOOTH PROGRESS ANIMATION
// ============================================================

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


// START PROGRESS ANIMATION

function startProgressAnimation() {

    cancelAnimationFrame(progressAnimationFrame);

    animateAudioProgress();

}


// STOP PROGRESS ANIMATION

function stopProgressAnimation() {

    cancelAnimationFrame(progressAnimationFrame);

    progressAnimationFrame = null;

    updateAudioProgress();

}


// ============================================================
// 22. PLAY / PAUSE NARRATION
// ============================================================

narrationToggle.addEventListener("click", async () => {

    if (narrationAudio.paused) {

        try {

            await narrationAudio.play();

            narrationStatus.textContent =
                "Narration is playing.";

        } catch (error) {

            console.error(
                "Narration playback error:",
                error
            );

            narrationStatus.textContent =
                "Unable to play narration. Check the audio file.";

        }

    } else {

        narrationAudio.pause();

        narrationStatus.textContent =
            "Narration paused.";

    }

});


// ============================================================
// 23. AUDIO EVENT LISTENERS
// ============================================================


// METADATA LOADED

narrationAudio.addEventListener("loadedmetadata", () => {

    totalDurationDisplay.textContent =
        formatTime(narrationAudio.duration);

    updateAudioProgress();

});


// AUDIO PLAY

narrationAudio.addEventListener("play", () => {

    isNarrationPlaying = true;

    updatePlayButton();

    startProgressAnimation();

});


// AUDIO PAUSE

narrationAudio.addEventListener("pause", () => {

    isNarrationPlaying = false;

    updatePlayButton();

    stopProgressAnimation();

});


// AUDIO ENDED

narrationAudio.addEventListener("ended", () => {

    isNarrationPlaying = false;

    updatePlayButton();

    stopProgressAnimation();

    narrationStatus.textContent =
        "Narration completed.";

});


// AUDIO ERROR

narrationAudio.addEventListener("error", () => {

    isNarrationPlaying = false;

    updatePlayButton();

    stopProgressAnimation();

    narrationStatus.textContent =
        "Narration file could not be found or played.";

});


// ============================================================
// 24. LANGUAGE SELECTION
// ============================================================

languageSelect.addEventListener("change", async () => {

    const selectedLanguage = languageSelect.value;

    if (!AVAILABLE_LANGUAGES.includes(selectedLanguage)) {
        return;
    }


    currentLanguage = selectedLanguage;


    // STOP CURRENT AUDIO

    narrationAudio.pause();

    narrationAudio.currentTime = 0;


    // LOAD NEW AUDIO

    updateNarration();


    // PLAY NEW LANGUAGE

    await autoPlayNarration();

});


// ============================================================
// 25. MUTE / UNMUTE
// ============================================================

soundToggle.addEventListener("click", () => {

    isMuted = !isMuted;

    narrationAudio.muted = isMuted;


    soundToggle.innerHTML =
        isMuted
            ? "&#128263;"
            : "&#128266;";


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
// 26. MODEL SELECTION BUTTONS
// ============================================================

modelButtons.forEach(button => {

    button.addEventListener("click", () => {

        if (button.disabled) {
            return;
        }

        const selectedModel =
            Number(button.dataset.model);

        loadModel(selectedModel);

    });

});


// ============================================================
// 27. PREVIOUS / NEXT MODEL
// ============================================================

function changeModel(direction) {

    const currentIndex =
        AVAILABLE_MODELS.indexOf(currentModel);

    const nextIndex =
        (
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
// 28. FULLSCREEN RESIZE
// ============================================================

function resizeViewer() {

    const width = window.innerWidth;

    const height = window.innerHeight;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

}

window.addEventListener("resize", resizeViewer);

resizeViewer();


// ============================================================
// 29. ANIMATION LOOP
// ============================================================

const clock = new THREE.Clock();


function animate() {

    requestAnimationFrame(animate);

    const delta = clock.getDelta();


    // UPDATE MODEL ANIMATION

    if (currentMixer) {

        currentMixer.update(delta);

    }


    // UPDATE ORBIT CONTROLS

    controls.update();


    // RENDER SCENE

    renderer.render(scene, camera);

}

animate();


// ============================================================
// 30. INITIALIZE VIEWER
// ============================================================

languageSelect.value = currentLanguage;

narrationAudio.muted = isMuted;

progressRing.style.strokeDasharray =
    CIRCLE_CIRCUMFERENCE;

resetAudioProgress();

updateModelSelection();

updatePlayButton();

loadModel(1);
