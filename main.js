
/* =========================================================
   KINOINGAN & SUMINUNDU
   AUGMENTED REALITY - MAIN.JS

   MindAR + Three.js + GLTFLoader + GLB Models

   FEATURES:
   - 12 IMAGE TARGETS
   - 12 SEPARATE GLB MODELS
   - UPRIGHT 3D CHARACTERS ON PHYSICAL BOOK
   - AUTOMATIC MODEL NORMALIZATION
   - AUTOMATIC MODEL BASE ALIGNMENT
   - SMOOTH POP-OUT ENTRANCE
   - AUTOMATIC GLB ANIMATIONS
   - ENGLISH NARRATION
   - AUTOMATIC AUDIO CONTROL
   - TAP TO PAUSE / RESUME ANIMATION
   - DRAG TO ROTATE
   - PINCH TO ZOOM
   - MOUSE WHEEL TO ZOOM
   - SINGLE ACTIVE TARGET
========================================================= */


// =========================================================
// 1. IMPORTS
// =========================================================

import {
    GLTFLoader
} from "./libs/three.js-r132/examples/jsm/loaders/GLTFLoader.js";

const THREE = window.MINDAR.IMAGE.THREE;


// =========================================================
// 2. CONFIGURATION
// =========================================================

const TARGET_FILE = "./assets/targets/pages.mind";

const MAX_TRACK = 1;

// Largest dimension of normalized models.
// Adjust after testing the actual physical book.

const AR_MODEL_SIZE = 2.0;


// POP-OUT ANIMATION SETTINGS

const POP_OUT_SPEED = 2;

const POP_OUT_HEIGHT = 0.0;


// MODEL INTERACTION SETTINGS

const ROTATION_SPEED = 0.01;

const MIN_ZOOM = 0.5;

const MAX_ZOOM = 2.0;


// =========================================================
// 3. PAGE CONFIGURATION
// ALL 12 ORIGINAL MODEL AND AUDIO PATHS PRESERVED
// =========================================================

const PAGES = [

    {
        targetIndex: 0,
        model: "./assets/models/1.glb",
        audio: "assets/audio/sound/en/1.mp3",
        scale: 0.08,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 1,
        model: "./assets/models/2.glb",
        audio: "./assets/audio/sound/en/2.mp3",
        scale: 0.08,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 2,
        model: "./assets/models/3.glb",
        audio: "./assets/audio/sound/en/3.mp3",
        scale: 0.08,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 3,
        model: "./assets/models/4.glb",
        audio: "./assets/audio/sound/en/4.mp3",
        scale: 0.04,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 4,
        model: "./assets/models/5.glb",
        audio: "./assets/audio/sound/en/5.mp3",
        scale: 0.04,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 5,
        model: "./assets/models/6.glb",
        audio: "./assets/audio/sound/en/6.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 6,
        model: "./assets/models/7.glb",
        audio: "./assets/audio/sound/en/7.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 7,
        model: "./assets/models/8.glb",
        audio: "./assets/audio/sound/en/8.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 8,
        model: "./assets/models/9.glb",
        audio: "./assets/audio/sound/en/9.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 9,
        model: "./assets/models/10.glb",
        audio: "./assets/audio/sound/en/10.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 10,
        model: "./assets/models/11.glb",
        audio: "./assets/audio/sound/en/11.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 11,
        model: "./assets/models/12.glb",
        audio: "./assets/audio/sound/en/12.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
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

    const container =
        document.querySelector("#ar-container");

    if (!container) {

        throw new Error(
            "AR container #ar-container was not found."
        );

    }

    if (
        !window.MINDAR ||
        !window.MINDAR.IMAGE
    ) {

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
// 6. LIGHTING
// =========================================================

function setupLighting(scene) {

    const hemisphereLight =
        new THREE.HemisphereLight(
            0xffffff,
            0x888899,
            1.5
        );

    scene.add(hemisphereLight);


    const directionalLight =
        new THREE.DirectionalLight(
            0xffffff,
            1.2
        );

    directionalLight.position.set(
        0,
        3,
        5
    );

    scene.add(directionalLight);

}


// =========================================================
// 7. GLTF LOADER
// =========================================================

function configureGLTFLoader() {

    return new GLTFLoader();

}


// =========================================================
// 8. NORMALIZE AND ORIENT MODEL
//
// IMPORTANT:
//
// MindAR image coordinates:
// X = horizontal across book
// Y = vertical across book
// Z = perpendicular to book
//
// GLB coordinates:
// X = horizontal
// Y = character height
// Z = character depth
//
// We rotate the character so its vertical
// axis points outward from the book.
// =========================================================

function normalizeModel(model, page) {

    // -------------------------------------
    // FIND ORIGINAL MODEL DIMENSIONS
    // -------------------------------------

    const originalBounds =
        new THREE.Box3().setFromObject(model);

    const center =
        originalBounds.getCenter(
            new THREE.Vector3()
        );

    const size =
        originalBounds.getSize(
            new THREE.Vector3()
        );

    const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
    );


    // -------------------------------------
    // CENTER GLB MODEL
    // -------------------------------------

    model.position.sub(center);


    // -------------------------------------
    // CREATE ORIENTATION GROUP
    // -------------------------------------

    const orientationGroup =
        new THREE.Group();

    // Rotate the character upright relative
    // to the physical book's surface.

    orientationGroup.rotation.x =
        Math.PI / 2;

    orientationGroup.add(model);


    // -------------------------------------
    // CREATE MODEL WRAPPER
    // -------------------------------------

    const modelWrapper =
        new THREE.Group();

    modelWrapper.add(orientationGroup);


    // -------------------------------------
    // AUTOMATIC SIZE NORMALIZATION
    // -------------------------------------

    let normalizedScale = 1;

    if (maxDimension > 0) {

        normalizedScale =
            AR_MODEL_SIZE / maxDimension;

        modelWrapper.scale.setScalar(
            normalizedScale
        );

    }


    // -------------------------------------
    // ALIGN MODEL BASE WITH BOOK
    // -------------------------------------

    const rotatedBounds =
        new THREE.Box3().setFromObject(
            orientationGroup
        );

    // Move the lowest point of the character
    // onto the book's surface.

    orientationGroup.position.z -=
        rotatedBounds.min.z;


    // -------------------------------------
    // POSITION MODEL ON BOOK
    // -------------------------------------

    modelWrapper.position.set(
        page.position.x,
        page.position.y,
        page.position.z
    );


    // -------------------------------------
    // STORE INTERACTION DATA
    // -------------------------------------

    modelWrapper.userData.originalScale =
        normalizedScale;

    modelWrapper.userData.zoomFactor = 1;

    modelWrapper.userData.popProgress = 1;


    // Keep a reference to the original
    // orientation group if needed for tuning.

    modelWrapper.userData.orientationGroup =
        orientationGroup;


    // -------------------------------------
    // HIDE UNTIL TARGET DETECTION
    // -------------------------------------

    modelWrapper.visible = false;


    console.log(
        `Page ${page.targetIndex + 1} dimensions:`,
        size
    );

    console.log(
        `Page ${page.targetIndex + 1} normalized scale:`,
        normalizedScale
    );

    console.log(
        `Page ${page.targetIndex + 1} ready for AR.`
    );


    return modelWrapper;

}


// =========================================================
// 9. LOAD INDIVIDUAL GLB MODEL
// =========================================================

async function loadModel(page, loader) {

    console.log(
        `Loading Page ${page.targetIndex + 1}...`
    );

    console.log("GLB REQUEST:", page.model);

const gltf = await loader.loadAsync(page.model);

console.log("GLB SUCCESS:", page.model);


    const modelWrapper =
        normalizeModel(
            gltf.scene,
            page
        );


    console.log(
        `Page ${page.targetIndex + 1} loaded successfully!`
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

    // Hide previous model
    activePage.model.visible = false;


    // Pause all previous animations
    activePage.actions.forEach(action => {

        action.paused = true;

    });


    // Stop previous narration
    stopAudio(activePage.audio);


    activePage = null;

}


// =========================================================
// 12. SETUP ANCHOR, ANIMATION AND AUDIO
// =========================================================

function setupAnchor(
    mindarThree,
    page,
    gltf,
    modelWrapper
) {

    // -------------------------------------
    // CREATE IMAGE TARGET ANCHOR
    // -------------------------------------

    const anchor =
        mindarThree.addAnchor(
            page.targetIndex
        );


    anchor.group.add(modelWrapper);


    // -------------------------------------
    // ANIMATION MIXER
    // -------------------------------------

    const mixer =
        new THREE.AnimationMixer(
            gltf.scene
        );

    const actions = [];

    gltf.animations.forEach(clip => {

        const action =
            mixer.clipAction(clip);

        action.reset();

        action.play();

        // Wait until target is detected
        action.paused = true;

        actions.push(action);

    });


    // -------------------------------------
    // AUDIO
    // -------------------------------------

    const audio =
        new Audio(page.audio);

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


        // Stop previously active page
        if (
            activePage &&
            activePage.audio !== audio
        ) {

            stopActivePage();

        }


        // Set current active page
        activePage = {

            targetIndex: page.targetIndex,

            model: modelWrapper,

            audio,

            actions,

            mixer

        };


        // Reset character rotation
        modelWrapper.rotation.set(
            0,
            0,
            0
        );


        // Reset zoom
        modelWrapper.userData.zoomFactor = 1;


        // Start pop-out animation
        modelWrapper.userData.popProgress = 0;

        modelWrapper.scale.setScalar(0);


        // Show character
        modelWrapper.visible = true;


        // Resume GLB animations
        actions.forEach(action => {

            action.paused = false;

        });


        // Start narration
        playAudio(audio);

    };


    // -------------------------------------
    // TARGET LOST
    // -------------------------------------

    anchor.onTargetLost = () => {

        console.log(
            `TARGET LOST: Page ${page.targetIndex + 1}`
        );


        // Hide model
        modelWrapper.visible = false;


        // Pause animations
        actions.forEach(action => {

            action.paused = true;

        });


        // Stop narration
        stopAudio(audio);


        // Clear active page only if this
        // is the currently active target.

        if (
            activePage &&
            activePage.audio === audio
        ) {

            activePage = null;

        }

    };


    return {

        model: modelWrapper,

        mixer,

        actions,

        audio,

        targetIndex: page.targetIndex

    };

}


// =========================================================
// 13. MODEL INTERACTIONS
//
// DRAG = ROTATE
// PINCH = ZOOM
// SCROLL = ZOOM
// TAP = PAUSE / RESUME ANIMATION
// =========================================================

function enableModelInteraction(
    renderer,
    camera
) {

    const canvas = renderer.domElement;

    canvas.style.touchAction = "none";


    const raycaster =
        new THREE.Raycaster();

    const pointer =
        new THREE.Vector2();


    const pointers = new Map();


    let previousPosition = null;

    let previousPinchDistance = null;

    let totalMovement = 0;

    let usedMultiTouch = false;


    // -------------------------------------
    // GET POINTER POSITION
    // -------------------------------------

    function getPointerPosition(event) {

        const rect =
            canvas.getBoundingClientRect();

        return {

            x: event.clientX - rect.left,

            y: event.clientY - rect.top

        };

    }


    // -------------------------------------
    // GET PINCH DISTANCE
    // -------------------------------------

    function getPinchDistance() {

        const positions =
            Array.from(pointers.values());

        if (positions.length < 2) return 0;


        const dx =
            positions[0].x - positions[1].x;

        const dy =
            positions[0].y - positions[1].y;


        return Math.sqrt(
            dx * dx + dy * dy
        );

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


        model.userData.zoomFactor =
            newZoom;


        // Preserve pop-out progress while zooming.
        const progress =
            model.userData.popProgress ?? 1;

        const eased =
            1 - Math.pow(1 - progress, 3);


        model.scale.setScalar(
            originalScale *
            newZoom *
            eased
        );

    }


    // -------------------------------------
    // POINTER DOWN
    // -------------------------------------

    canvas.addEventListener(
        "pointerdown",

        event => {

            if (!activePage) return;


            canvas.setPointerCapture(
                event.pointerId
            );


            const position =
                getPointerPosition(event);


            pointers.set(
                event.pointerId,
                position
            );


            if (pointers.size === 1) {

                previousPosition = position;

                totalMovement = 0;

                usedMultiTouch = false;

            }


            if (pointers.size === 2) {

                usedMultiTouch = true;

                previousPinchDistance =
                    getPinchDistance();

                previousPosition = null;

            }

        }

    );


    // -------------------------------------
    // POINTER MOVE
    // -------------------------------------

    canvas.addEventListener(
        "pointermove",

        event => {

            if (!activePage) return;

            if (!pointers.has(event.pointerId)) return;


            const currentPosition =
                getPointerPosition(event);


            pointers.set(
                event.pointerId,
                currentPosition
            );


            // PINCH TO ZOOM
            if (pointers.size === 2) {

                const currentDistance =
                    getPinchDistance();


                if (
                    previousPinchDistance &&
                    previousPinchDistance > 0
                ) {

                    const zoomRatio =
                        currentDistance /
                        previousPinchDistance;


                    applyZoom(
                        activePage.model,
                        zoomRatio
                    );

                }


                previousPinchDistance =
                    currentDistance;

                return;

            }


            // DRAG TO ROTATE
            if (
                pointers.size === 1 &&
                previousPosition
            ) {

                const deltaX =
                    currentPosition.x -
                    previousPosition.x;

                const deltaY =
                    currentPosition.y -
                    previousPosition.y;


                totalMovement +=
                    Math.abs(deltaX) +
                    Math.abs(deltaY);


                activePage.model.rotation.y +=
                    deltaX * ROTATION_SPEED;


                activePage.model.rotation.x +=
                    deltaY * ROTATION_SPEED;


                previousPosition =
                    currentPosition;

            }

        }

    );


    // -------------------------------------
    // POINTER UP
    // -------------------------------------

    canvas.addEventListener(
        "pointerup",

        event => {

            if (!pointers.has(event.pointerId)) return;


            const wasTap =
                totalMovement < 10 &&
                pointers.size === 1 &&
                !usedMultiTouch;


            const position =
                getPointerPosition(event);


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

                const rect =
                    canvas.getBoundingClientRect();


                pointer.x =
                    (position.x / rect.width) * 2 - 1;

                pointer.y =
                    -(position.y / rect.height) * 2 + 1;


                raycaster.setFromCamera(
                    pointer,
                    camera
                );


                const intersects =
                    raycaster.intersectObject(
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

        }

    );


    // -------------------------------------
    // POINTER CANCEL
    // -------------------------------------

    canvas.addEventListener(
        "pointercancel",

        event => {

            pointers.delete(event.pointerId);

            previousPosition = null;

            previousPinchDistance = null;


            if (pointers.size === 0) {

                usedMultiTouch = false;

            }

        }

    );


    // -------------------------------------
    // MOUSE WHEEL ZOOM
    // -------------------------------------

    canvas.addEventListener(
        "wheel",

        event => {

            if (!activePage) return;

            event.preventDefault();


            const factor =
                event.deltaY < 0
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
//
// Handles:
// - GLB animations
// - Pop-out animation
// - Rendering
// =========================================================

function startRenderingLoop(
    renderer,
    scene,
    camera,
    mixers,
    models
) {

    const clock =
        new THREE.Clock();


    renderer.setAnimationLoop(() => {

        const delta =
            clock.getDelta();


        // -------------------------------------
        // UPDATE GLB ANIMATIONS
        // -------------------------------------

        mixers.forEach(mixer => {

            mixer.update(delta);

        });


        // -------------------------------------
        // UPDATE POP-OUT ANIMATION
        // -------------------------------------

        models.forEach(model => {

            if (!model.visible) return;


            const progress =
                model.userData.popProgress ?? 1;


            if (progress < 1) {

                const nextProgress =
                    Math.min(
                        progress + delta * POP_OUT_SPEED,
                        1
                    );


                model.userData.popProgress =
                    nextProgress;


                // Cubic ease-out
                const eased =
                    1 - Math.pow(
                        1 - nextProgress,
                        3
                    );


                const originalScale =
                    model.userData.originalScale;

                const zoomFactor =
                    model.userData.zoomFactor || 1;


                model.scale.setScalar(

                    originalScale *
                    eased *
                    zoomFactor

                );

            }

        });


        // -------------------------------------
        // RENDER
        // -------------------------------------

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

        mindarThree =
            initializeMindAR();


        const {
            renderer,
            scene,
            camera
        } = mindarThree;


        // -------------------------------------
        // LIGHTING
        // -------------------------------------

        setupLighting(scene);


        // -------------------------------------
        // GLTF LOADER
        // -------------------------------------

        const loader =
            configureGLTFLoader();


        // -------------------------------------
        // STORAGE
        // -------------------------------------

        const pageObjects = [];

        const mixers = [];


        // -------------------------------------
        // LOAD ALL 12 MODELS
        // -------------------------------------

        console.log(
            "Beginning model loading..."
        );


        for (const page of PAGES) {

            console.log(
                `Checking Page ${page.targetIndex + 1}...`
            );


            try {

                const loaded =
                    await loadModel(
                        page,
                        loader
                    );


                const pageObject =
                    setupAnchor(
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
        // ENABLE INTERACTIONS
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

            mixers,

            pageObjects.map(page => page.model)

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
