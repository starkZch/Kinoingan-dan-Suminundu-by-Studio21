
/* =========================================================
   KINOINGAN & SUMINUNDU
   AUGMENTED REALITY - MAIN.JS

   MindAR + Three.js + GLTFLoader + GLB Models

   FEATURES:
   - 12 IMAGE TARGETS
   - 12 SEPARATE GLB MODELS
   - AUTOMATIC MODEL NORMALIZATION
   - MISSING MODEL ERROR HANDLING
   - AUTOMATIC ANIMATIONS
   - ENGLISH NARRATION
   - AUTOMATIC AUDIO CONTROL
   - TAP TO PAUSE / RESUME ANIMATION
   - DRAG TO ROTATE
   - PINCH / SCROLL TO ZOOM
   - SINGLE ACTIVE TARGET
========================================================= */


// =========================================================
// 1. IMPORTS
// =========================================================

import {
    GLTFLoader
} from "/libs/three.js-r132/examples/jsm/loaders/GLTFLoader.js";

const THREE = window.MINDAR.IMAGE.THREE;


// =========================================================
// 2. CONFIGURATION
// =========================================================

const TARGET_FILE = "/assets/targets/pages.mind";

const MAX_TRACK = 1;

// AR MODEL SIZE
// Automatically makes the largest dimension of each model
// equal to this value after normalization.

const AR_MODEL_SIZE = 0.6;


// =========================================================
// 3. PAGE CONFIGURATION
// KEEPING ALL ORIGINAL TARGETS, PATHS AND POSITIONS
// =========================================================

const PAGES = [

    {
        targetIndex: 0,
        model: "./assets/models/1.glb",
        audio: "assets/audio/sound/en/1.mp3",
        scale: 0.08,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 1,
        model: "./assets/models/2.glb",
        audio: "assets/audio/sound/en/2.mp3",
        scale: 0.08,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 2,
        model: "./assets/models/3.glb",
        audio: "assets/audio/sound/en/3.mp3",
        scale: 0.08,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 3,
        model: "./assets/models/4.glb",
        audio: "assets/audio/sound/en/4.mp3",
        scale: 0.04,
        position: { x: -0.1, y: -0.4, z: -1.0 }
    },

    {
        targetIndex: 4,
        model: "./assets/models/5.glb",
        audio: "assets/audio/sound/en/5.mp3",
        scale: 0.04,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 5,
        model: "./assets/models/6.glb",
        audio: "assets/audio/sound/en/6.mp3",
        scale: 0.06,
        position: { x: 0, y: -1.0, z: 0 }
    },

    {
        targetIndex: 6,
        model: "./assets/models/7.glb",
        audio: "assets/audio/sound/en/7.mp3",
        scale: 0.02,
        position: { x: 0, y: -0.6, z: 0 }
    },

    {
        targetIndex: 7,
        model: "./assets/models/8.glb",
        audio: "assets/audio/sound/en/8.mp3",
        scale: 0.02,
        position: { x: 0, y: -0.5, z: 0 }
    },

    {
        targetIndex: 8,
        model: "./assets/models/9.glb",
        audio: "assets/audio/sound/en/9.mp3",
        scale: 0.02,
        position: { x: 0, y: -0.3, z: 0 }
    },

    {
        targetIndex: 9,
        model: "./assets/models/10.glb",
        audio: "assets/audio/sound/en/10.mp3",
        scale: 0.06,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 10,
        model: "./assets/models/11.glb",
        audio: "assets/audio/sound/en/11.mp3",
        scale: 0.06,
        position: { x: 0, y: -0.4, z: 0 }
    },

    {
        targetIndex: 11,
        model: "./assets/models/12.glb",
        audio: "assets/audio/sound/en/12.mp3",
        scale: 0.06,
        position: { x: 0, y: -0.4, z: 0 }
    }

];


// =========================================================
// 4. GLOBAL VARIABLES
// =========================================================

let mindarThree = null;

let activePage = null;


// =========================================================
// 5. INITIALIZE MINDAR
// =========================================================

function initializeMindAR() {

    const container = document.querySelector("#ar-container");

    if (!container) {

        throw new Error(
            "AR container #ar-container was not found."
        );

    }

    if (!window.MINDAR || !window.MINDAR.IMAGE) {

        throw new Error(
            "MindAR library was not loaded before main.js."
        );

    }

    return new window.MINDAR.IMAGE.MindARThree({

        container: container,

        imageTargetSrc: TARGET_FILE,

        maxTrack: MAX_TRACK

    });

}


// =========================================================
// 6. SETUP LIGHTING
// =========================================================

function setupLighting(scene) {

    const light = new THREE.HemisphereLight(
        0xffffff,
        0xbbbbff,
        1
    );

    scene.add(light);

}


// =========================================================
// 7. CONFIGURE GLTF LOADER
// =========================================================

function configureGLTFLoader() {

    return new GLTFLoader();

}


// =========================================================
// 8. NORMALIZE MODEL SIZE
// SAME METHOD AS VIEW.HTML
// =========================================================

function normalizeModel(model, page) {

    // FIND MODEL BOUNDING BOX

    const boundingBox =
        new THREE.Box3().setFromObject(model);

    // FIND MODEL CENTER

    const center =
        boundingBox.getCenter(new THREE.Vector3());

    // FIND MODEL DIMENSIONS

    const size =
        boundingBox.getSize(new THREE.Vector3());

    // FIND LARGEST DIMENSION

    const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
    );


    // CENTER THE MODEL

    model.position.sub(center);


    // CREATE MODEL WRAPPER

    const modelWrapper = new THREE.Group();

    modelWrapper.add(model);


    // AUTOMATICALLY NORMALIZE MODEL SIZE

    let normalizedScale = 1;

    if (maxDimension > 0) {

        normalizedScale =
            AR_MODEL_SIZE / maxDimension;

        modelWrapper.scale.setScalar(
            normalizedScale
        );

    }


    // APPLY ORIGINAL PAGE POSITION

    modelWrapper.position.set(
        page.position.x,
        page.position.y,
        page.position.z
    );


    // STORE SCALE FOR ZOOM FUNCTION

    modelWrapper.userData.originalScale =
        normalizedScale;

    modelWrapper.userData.zoomFactor = 1;


    // HIDE UNTIL TARGET IS DETECTED

    modelWrapper.visible = false;


    console.log(
        `Page ${page.targetIndex + 1} model dimensions:`,
        size
    );

    console.log(
        `Page ${page.targetIndex + 1} normalized scale:`,
        normalizedScale
    );

    return modelWrapper;

}


// =========================================================
// 9. LOAD GLB MODEL
// =========================================================

async function loadModel(page, loader) {

    console.log(
        `Loading model for Page ${page.targetIndex + 1}...`
    );

    const gltf = await loader.loadAsync(page.model);

    // NORMALIZE MODEL

    const modelWrapper = normalizeModel(
        gltf.scene,
        page
    );

    console.log(
        `Page ${page.targetIndex + 1} model loaded successfully!`
    );

    return {

        gltf,

        model: modelWrapper

    };

}


// =========================================================
// 10. AUDIO MANAGEMENT
// =========================================================

function stopAudio(audio) {

    if (!audio) return;

    audio.pause();

    audio.currentTime = 0;

}


function playAudio(audio) {

    if (!audio) return;

    audio.currentTime = 0;

    const playback = audio.play();

    if (playback) {

        playback.catch(error => {

            console.warn(
                "Audio playback failed:",
                error
            );

        });

    }

}


// =========================================================
// 11. STOP ACTIVE PAGE
// =========================================================

function stopActivePage() {

    if (!activePage) return;

    activePage.model.visible = false;

    activePage.actions.forEach(action => {

        action.paused = true;

    });

    stopAudio(activePage.audio);

    activePage = null;

}


// =========================================================
// 12. SETUP ANCHOR, ANIMATION AND AUDIO
// =========================================================

function setupAnchor(mindarThree, page, gltf, modelWrapper) {

    // USE ORIGINAL TARGET INDEX

    const anchor = mindarThree.addAnchor(
        page.targetIndex
    );

    const model = modelWrapper;

    anchor.group.add(model);


    // -------------------------------------
    // ANIMATION SETUP
    // -------------------------------------

    const mixer = new THREE.AnimationMixer(
        gltf.scene
    );

    const actions = [];

    gltf.animations.forEach(clip => {

        const action = mixer.clipAction(clip);

        action.play();

        action.paused = true;

        actions.push(action);

    });


    // -------------------------------------
    // AUDIO SETUP
    // -------------------------------------

    const audio = new Audio(page.audio);

    audio.loop = false;

    audio.preload = "auto";

    audio.addEventListener("error", () => {

        console.warn(
            `Audio unavailable for Page ${page.targetIndex + 1}:`,
            page.audio
        );

    });


    // -------------------------------------
    // TARGET FOUND
    // -------------------------------------

    anchor.onTargetFound = () => {

        console.log(
            `TARGET FOUND: Page ${page.targetIndex + 1}`
        );

        // STOP PREVIOUS PAGE IF DIFFERENT

        if (
            activePage &&
            activePage.audio !== audio
        ) {

            stopActivePage();

        }


        // SET ACTIVE PAGE

        activePage = {

            targetIndex: page.targetIndex,

            model,

            audio,

            actions

        };


        // SHOW MODEL

        model.visible = true;


        // RESUME ANIMATIONS

        actions.forEach(action => {

            action.paused = false;

        });


        // PLAY NARRATION

        playAudio(audio);

    };


    // -------------------------------------
    // TARGET LOST
    // -------------------------------------

    anchor.onTargetLost = () => {

        console.log(
            `TARGET LOST: Page ${page.targetIndex + 1}`
        );


        // HIDE MODEL

        model.visible = false;


        // PAUSE ANIMATIONS

        actions.forEach(action => {

            action.paused = true;

        });


        // STOP NARRATION

        stopAudio(audio);


        // CLEAR ACTIVE PAGE

        if (
            activePage &&
            activePage.audio === audio
        ) {

            activePage = null;

        }

    };


    return {

        model,

        mixer,

        actions,

        audio,

        targetIndex: page.targetIndex

    };

}


// =========================================================
// 13. MODEL INTERACTION
// =========================================================

function enableModelInteraction(renderer, camera) {

    const canvas = renderer.domElement;

    canvas.style.touchAction = "none";

    const raycaster = new THREE.Raycaster();

    const pointer = new THREE.Vector2();

    const pointers = new Map();

    let previousPosition = null;

    let previousPinchDistance = null;

    let totalMovement = 0;

    let usedMultiTouch = false;

    const ROTATION_SPEED = 0.01;

    const MIN_ZOOM = 0.5;

    const MAX_ZOOM = 2.0;


    // -------------------------------------
    // GET POINTER POSITION
    // -------------------------------------

    function getPointerPosition(event) {

        const rect = canvas.getBoundingClientRect();

        return {

            x: event.clientX - rect.left,

            y: event.clientY - rect.top

        };

    }


    // -------------------------------------
    // GET PINCH DISTANCE
    // -------------------------------------

    function getPinchDistance() {

        const positions = Array.from(pointers.values());

        if (positions.length < 2) return 0;

        const dx = positions[0].x - positions[1].x;

        const dy = positions[0].y - positions[1].y;

        return Math.sqrt(dx * dx + dy * dy);

    }


    // -------------------------------------
    // APPLY ZOOM
    // -------------------------------------

    function applyZoom(model, factor) {

        if (!model) return;

        const originalScale =
            model.userData.originalScale;

        const currentZoom =
            model.userData.zoomFactor || 1;

        const newZoom = Math.min(

            Math.max(
                currentZoom * factor,
                MIN_ZOOM
            ),

            MAX_ZOOM

        );

        model.userData.zoomFactor = newZoom;

        model.scale.setScalar(
            originalScale * newZoom
        );

    }


    // -------------------------------------
    // POINTER DOWN
    // -------------------------------------

    canvas.addEventListener("pointerdown", event => {

        if (!activePage) return;

        canvas.setPointerCapture(event.pointerId);

        const position = getPointerPosition(event);

        pointers.set(event.pointerId, position);

        if (pointers.size === 1) {

            previousPosition = position;

            totalMovement = 0;

            usedMultiTouch = false;

        }

        if (pointers.size === 2) {

            usedMultiTouch = true;

            previousPinchDistance = getPinchDistance();

            previousPosition = null;

        }

    });


    // -------------------------------------
    // POINTER MOVE
    // -------------------------------------

    canvas.addEventListener("pointermove", event => {

        if (!activePage) return;

        if (!pointers.has(event.pointerId)) return;

        const currentPosition = getPointerPosition(event);

        pointers.set(event.pointerId, currentPosition);


        // PINCH TO ZOOM

        if (pointers.size === 2) {

            const currentDistance = getPinchDistance();

            if (
                previousPinchDistance &&
                previousPinchDistance > 0
            ) {

                const zoomRatio =
                    currentDistance / previousPinchDistance;

                applyZoom(
                    activePage.model,
                    zoomRatio
                );

            }

            previousPinchDistance = currentDistance;

            return;

        }


        // DRAG TO ROTATE

        if (
            pointers.size === 1 &&
            previousPosition
        ) {

            const deltaX =
                currentPosition.x - previousPosition.x;

            const deltaY =
                currentPosition.y - previousPosition.y;

            totalMovement +=
                Math.abs(deltaX) + Math.abs(deltaY);

            activePage.model.rotation.y +=
                deltaX * ROTATION_SPEED;

            activePage.model.rotation.x +=
                deltaY * ROTATION_SPEED;

            previousPosition = currentPosition;

        }

    });


    // -------------------------------------
    // POINTER UP
    // -------------------------------------

    canvas.addEventListener("pointerup", event => {

        if (!pointers.has(event.pointerId)) return;

        const wasTap =
            totalMovement < 10 &&
            pointers.size === 1 &&
            !usedMultiTouch;

        const position = getPointerPosition(event);

        pointers.delete(event.pointerId);

        if (pointers.size === 1) {

            previousPosition =
                Array.from(pointers.values())[0];

            previousPinchDistance = null;

        } else {

            previousPosition = null;

            previousPinchDistance = null;

        }


        // TAP TO PAUSE / RESUME

        if (wasTap && activePage) {

            const rect = canvas.getBoundingClientRect();

            pointer.x =
                (position.x / rect.width) * 2 - 1;

            pointer.y =
                -(position.y / rect.height) * 2 + 1;

            raycaster.setFromCamera(
                pointer,
                camera
            );

            const intersects = raycaster.intersectObject(
                activePage.model,
                true
            );

            if (intersects.length > 0) {

                const shouldPause =
                    !activePage.actions.every(
                        action => action.paused
                    );

                activePage.actions.forEach(action => {

                    action.paused = shouldPause;

                });

            }

        }

        if (pointers.size === 0) {

            usedMultiTouch = false;

        }

    });


    // -------------------------------------
    // POINTER CANCEL
    // -------------------------------------

    canvas.addEventListener("pointercancel", event => {

        pointers.delete(event.pointerId);

        previousPosition = null;

        previousPinchDistance = null;

        if (pointers.size === 0) {

            usedMultiTouch = false;

        }

    });


    // -------------------------------------
    // MOUSE WHEEL ZOOM
    // -------------------------------------

    canvas.addEventListener(
        "wheel",

        event => {

            if (!activePage) return;

            event.preventDefault();

            const factor = event.deltaY < 0
                ? 1.1
                : 0.9;

            applyZoom(
                activePage.model,
                factor
            );

        },

        { passive: false }

    );

}


// =========================================================
// 14. RENDERING LOOP
// =========================================================

function startRenderingLoop(
    renderer,
    scene,
    camera,
    mixers
) {

    const clock = new THREE.Clock();

    renderer.setAnimationLoop(() => {

        const delta = clock.getDelta();

        mixers.forEach(mixer => {

            mixer.update(delta);

        });

        renderer.render(
            scene,
            camera
        );

    });

}


// =========================================================
// 15. START AR EXPERIENCE
// =========================================================

async function startAR() {

    try {

        console.log(
            "Initializing Kinoingan & Suminundu AR..."
        );


        // -------------------------------------
        // INITIALIZE MINDAR
        // -------------------------------------

        mindarThree = initializeMindAR();

        const {
            renderer,
            scene,
            camera
        } = mindarThree;


        // -------------------------------------
        // SETUP LIGHTING
        // -------------------------------------

        setupLighting(scene);


        // -------------------------------------
        // CONFIGURE GLTF LOADER
        // -------------------------------------

        const loader = configureGLTFLoader();


        // -------------------------------------
        // STORE LOADED MODELS
        // -------------------------------------

        const pageObjects = [];

        const mixers = [];


        // -------------------------------------
        // LOAD MODELS INDIVIDUALLY
        // -------------------------------------

        console.log(
            "Beginning model loading..."
        );

        for (const page of PAGES) {

            console.log(
                `Checking Page ${page.targetIndex + 1}...`
            );

            try {

                const loaded = await loadModel(
                    page,
                    loader
                );

                const pageObject = setupAnchor(
                    mindarThree,
                    page,
                    loaded.gltf,
                    loaded.model
                );

                pageObjects.push(pageObject);

                mixers.push(pageObject.mixer);

                console.log(
                    `Page ${page.targetIndex + 1} READY!`
                );

            }

            catch (error) {

                console.error(
                    `Page ${page.targetIndex + 1} FAILED TO LOAD:`,
                    error
                );

                console.warn(
                    `Skipping Page ${page.targetIndex + 1}.`
                );

            }

        }


        // -------------------------------------
        // ENABLE INTERACTION
        // -------------------------------------

        enableModelInteraction(
            renderer,
            camera
        );


        // -------------------------------------
        // START CAMERA
        // -------------------------------------

        console.log(
            "Starting MindAR camera..."
        );

        await mindarThree.start();


        // -------------------------------------
        // START RENDERING
        // -------------------------------------

        startRenderingLoop(
            renderer,
            scene,
            camera,
            mixers
        );


        // -------------------------------------
        // FINAL STATUS
        // -------------------------------------

        console.log(
            "================================="
        );

        console.log(
            "KINOINGAN & SUMINUNDU AR READY!"
        );

        console.log(
            `Successfully loaded: ${pageObjects.length}/${PAGES.length} models`
        );

        console.log(
            `Skipped: ${PAGES.length - pageObjects.length} models`
        );

        console.log(
            "================================="
        );

    }

    catch (error) {

        console.error(
            "AR INITIALIZATION FAILED:",
            error
        );

    }

}


// =========================================================
// 16. DOM CONTENT LOADED
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        startAR();

    }
);
