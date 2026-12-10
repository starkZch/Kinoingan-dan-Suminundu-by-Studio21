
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
   - OPTIMIZED MODEL LOADING
   - OPTIMIZED RENDERING
========================================================= */


/* =========================================================
   1. IMPORTS
========================================================= */

import {
    GLTFLoader
} from "/libs/three.js-r132/examples/jsm/loaders/GLTFLoader.js";

const THREE = window.MINDAR.IMAGE.THREE;


/* =========================================================
   2. CONFIGURATION
========================================================= */

const TARGET_FILE = "/assets/targets/pages.mind";

const MAX_TRACK = 1;

// Tracking tolerance.
// Lower missTolerance = faster target-loss response,
// but can cause flickering if tracking is unstable.

const MISS_TOLERANCE = 2;
const WARMUP_TOLERANCE = 3;


// Largest dimension of normalized models.

const AR_MODEL_SIZE = 2.0;


// POP-OUT ANIMATION SETTINGS

const POP_OUT_SPEED = 2;

const POP_OUT_HEIGHT = 0.0;


// MODEL INTERACTION SETTINGS

const ROTATION_SPEED = 0.01;

const MIN_ZOOM = 0.5;

const MAX_ZOOM = 2.0;


// PERFORMANCE SETTINGS

const MODEL_BATCH_SIZE = 3;

const MAX_PIXEL_RATIO = 1.5;

const MAX_FRAME_DELTA = 0.05;


/* =========================================================
   3. PAGE CONFIGURATION

   ALL 12 ORIGINAL MODEL PATHS, AUDIO PATHS,
   SCALE VALUES AND POSITIONS PRESERVED.
========================================================= */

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
        audio: "assets/audio/sound/en/2.mp3",
        scale: 0.08,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 2,
        model: "./assets/models/3.glb",
        audio: "assets/audio/sound/en/3.mp3",
        scale: 0.08,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 3,
        model: "./assets/models/4.glb",
        audio: "assets/audio/sound/en/4.mp3",
        scale: 0.04,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 4,
        model: "./assets/models/5.glb",
        audio: "assets/audio/sound/en/5.mp3",
        scale: 0.04,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 5,
        model: "./assets/models/6.glb",
        audio: "assets/audio/sound/en/6.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 6,
        model: "./assets/models/7.glb",
        audio: "assets/audio/sound/en/7.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 7,
        model: "./assets/models/8.glb",
        audio: "assets/audio/sound/en/8.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 8,
        model: "./assets/models/9.glb",
        audio: "assets/audio/sound/en/9.mp3",
        scale: 0.02,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 9,
        model: "./assets/models/10.glb",
        audio: "assets/audio/sound/en/10.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 10,
        model: "./assets/models/11.glb",
        audio: "assets/audio/sound/en/11.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    },

    {
        targetIndex: 11,
        model: "./assets/models/12.glb",
        audio: "assets/audio/sound/en/12.mp3",
        scale: 0.06,
        position: { x: 0, y: 0, z: 0.02 }
    }

];


/* =========================================================
   4. GLOBAL VARIABLES
========================================================= */

let mindarThree = null;

let activePage = null;

let pageObjects = [];


/* =========================================================
   5. INITIALIZE MINDAR
========================================================= */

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

        maxTrack: MAX_TRACK,

        missTolerance: MISS_TOLERANCE,

        warmupTolerance: WARMUP_TOLERANCE

    });

}


/* =========================================================
   6. LIGHTING
========================================================= */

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


/* =========================================================
   7. GLTF LOADER
========================================================= */

function configureGLTFLoader() {

    return new GLTFLoader();

}


/* =========================================================
   8. NORMALIZE AND ORIENT MODEL

   MindAR image coordinates:
   X = horizontal across book
   Y = vertical across book
   Z = perpendicular to book

   GLB coordinates:
   X = horizontal
   Y = character height
   Z = character depth

   The orientation group rotates the character
   upright relative to the physical book.
========================================================= */

function normalizeModel(model, page) {

    // FIND ORIGINAL MODEL DIMENSIONS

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


    // CENTER GLB MODEL

    model.position.sub(center);


    // CREATE ORIENTATION GROUP

    const orientationGroup =
        new THREE.Group();

    orientationGroup.rotation.x =
        Math.PI / 2;

    orientationGroup.add(model);


    // CREATE MODEL WRAPPER

    const modelWrapper =
        new THREE.Group();

    modelWrapper.add(orientationGroup);


    // AUTOMATIC SIZE NORMALIZATION

    let normalizedScale = 1;

    if (maxDimension > 0) {

        normalizedScale =
            AR_MODEL_SIZE / maxDimension;

        modelWrapper.scale.setScalar(
            normalizedScale
        );

    }


    // ALIGN MODEL BASE WITH BOOK

    const rotatedBounds =
        new THREE.Box3().setFromObject(
            orientationGroup
        );

    orientationGroup.position.z -=
        rotatedBounds.min.z;


    // POSITION MODEL ON BOOK

    modelWrapper.position.set(
        page.position.x,
        page.position.y,
        page.position.z
    );


    // STORE INTERACTION DATA

    modelWrapper.userData.originalScale =
        normalizedScale;

    modelWrapper.userData.zoomFactor = 1;

    modelWrapper.userData.popProgress = 1;

    modelWrapper.userData.orientationGroup =
        orientationGroup;


    // HIDE UNTIL TARGET DETECTION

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


/* =========================================================
   9. LOAD INDIVIDUAL GLB MODEL
========================================================= */

async function loadModel(page, loader) {

    console.log(
        `Loading Page ${page.targetIndex + 1}...`
    );

    const gltf =
        await loader.loadAsync(page.model);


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


/* =========================================================
   10. AUDIO MANAGEMENT
========================================================= */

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


/* =========================================================
   11. STOP ACTIVE PAGE
========================================================= */

function stopActivePage() {

    if (!activePage) return;


    // HIDE PREVIOUS MODEL

    activePage.model.visible = false;


    // PAUSE PREVIOUS ANIMATIONS

    activePage.actions.forEach(action => {

        action.paused = true;

    });


    // STOP PREVIOUS NARRATION

    stopAudio(activePage.audio);


    activePage = null;

}


/* =========================================================
   12. SETUP ANCHOR, ANIMATION AND AUDIO
========================================================= */

function setupAnchor(
    mindarThree,
    page,
    gltf,
    modelWrapper
) {

    // CREATE IMAGE TARGET ANCHOR

    const anchor =
        mindarThree.addAnchor(
            page.targetIndex
        );

    anchor.group.add(modelWrapper);


    // ANIMATION MIXER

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

        // Wait until target is detected.

        action.paused = true;

        actions.push(action);

    });


    // AUDIO

    const audio =
        new Audio(page.audio);

    audio.loop = false;

    // Metadata preload reduces initial loading
    // compared with downloading every audio file
    // immediately.

    audio.preload = "metadata";


    audio.addEventListener("error", () => {

        console.warn(
            `Audio unavailable for Page ${page.targetIndex + 1}:`,
            page.audio
        );

    });


    // TARGET FOUND

    anchor.onTargetFound = () => {

        console.log(
            `TARGET FOUND: Page ${page.targetIndex + 1}`
        );


        // Stop any previously active page.

        if (activePage) {

            if (activePage.audio !== audio) {

                stopActivePage();

            }

        }


        // SET CURRENT ACTIVE PAGE

        activePage = {

            targetIndex: page.targetIndex,

            model: modelWrapper,

            audio,

            actions,

            mixer

        };


        // RESET CHARACTER ROTATION

        modelWrapper.rotation.set(
            0,
            0,
            0
        );


        // RESET ZOOM

        modelWrapper.userData.zoomFactor = 1;


        // START POP-OUT ANIMATION

        modelWrapper.userData.popProgress = 0;

        modelWrapper.scale.setScalar(0);


        // SHOW CHARACTER

        modelWrapper.visible = true;


        // RESUME GLB ANIMATIONS

        actions.forEach(action => {

            action.paused = false;

        });


        // START NARRATION

        playAudio(audio);

    };


    // TARGET LOST

    anchor.onTargetLost = () => {

        console.log(
            `TARGET LOST: Page ${page.targetIndex + 1}`
        );


        // HIDE MODEL IMMEDIATELY

        modelWrapper.visible = false;


        // PAUSE ANIMATIONS

        actions.forEach(action => {

            action.paused = true;

        });


        // STOP NARRATION

        stopAudio(audio);


        // CLEAR ACTIVE PAGE ONLY IF THIS
        // IS THE CURRENTLY TRACKED TARGET.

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


/* =========================================================
   13. MODEL INTERACTIONS

   DRAG = ROTATE
   PINCH = ZOOM
   SCROLL = ZOOM
   TAP = PAUSE / RESUME ANIMATION
========================================================= */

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


    // GET POINTER POSITION

    function getPointerPosition(event) {

        const rect =
            canvas.getBoundingClientRect();

        return {

            x: event.clientX - rect.left,

            y: event.clientY - rect.top

        };

    }


    // GET PINCH DISTANCE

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


    // APPLY ZOOM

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


        // PRESERVE POP-OUT PROGRESS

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


    // POINTER DOWN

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


    // POINTER MOVE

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


    // POINTER UP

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


    // POINTER CANCEL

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


    // MOUSE WHEEL ZOOM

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


/* =========================================================
   14. RENDERING LOOP

   OPTIMIZATIONS:
   - Update only the active model's mixer.
   - Update only the active model's pop-out animation.
   - Clamp large frame deltas.
   - Render the scene normally.
========================================================= */

function startRenderingLoop(
    renderer,
    scene,
    camera
) {

    const clock =
        new THREE.Clock();


    renderer.setAnimationLoop(() => {

        // Prevent large animation jumps after
        // the browser temporarily pauses rendering.

        const delta = Math.min(
            clock.getDelta(),
            MAX_FRAME_DELTA
        );


        // UPDATE ACTIVE MODEL ANIMATION

        if (activePage) {

            if (activePage.model.visible) {

                activePage.mixer.update(delta);


                // UPDATE POP-OUT ANIMATION

                const model =
                    activePage.model;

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


                    // CUBIC EASE-OUT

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

            }

        }


        // RENDER

        renderer.render(
            scene,
            camera
        );

    });

}


/* =========================================================
   15. LOAD MODELS IN BATCHES

   Loading three models at a time reduces the
   long wait caused by loading every model
   sequentially, without launching all 12
   downloads simultaneously.
========================================================= */

async function loadAllModels(
    mindarThree,
    loader
) {

    const loadedPages = [];


    for (
        let i = 0;
        i < PAGES.length;
        i += MODEL_BATCH_SIZE
    ) {

        const batch =
            PAGES.slice(
                i,
                i + MODEL_BATCH_SIZE
            );


        console.log(
            `Loading model batch ${Math.floor(i / MODEL_BATCH_SIZE) + 1}...`
        );


        const results = await Promise.all(

            batch.map(async page => {

                try {

                    console.log(
                        `Checking Page ${page.targetIndex + 1}...`
                    );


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


                    console.log(
                        `Page ${page.targetIndex + 1} READY!`
                    );


                    return pageObject;

                }

                catch (error) {

                    console.error(
                        `Page ${page.targetIndex + 1} FAILED TO LOAD:`,
                        error
                    );

                    console.warn(
                        `Skipping Page ${page.targetIndex + 1}.`
                    );

                    return null;

                }

            })

        );


        results.forEach(result => {

            if (result) {

                loadedPages.push(result);

            }

        });

    }


    return loadedPages;

}


/* =========================================================
   16. START AR EXPERIENCE
========================================================= */

async function startAR() {

    try {

        console.log(
            "Initializing Kinoingan & Suminundu AR..."
        );


        // INITIALIZE MINDAR

        mindarThree =
            initializeMindAR();


        const {
            renderer,
            scene,
            camera
        } = mindarThree;


        // PERFORMANCE SETTINGS

        renderer.setPixelRatio(

            Math.min(
                window.devicePixelRatio || 1,
                MAX_PIXEL_RATIO
            )

        );

        renderer.shadowMap.enabled = false;


        // LIGHTING

        setupLighting(scene);


        // GLTF LOADER

        const loader =
            configureGLTFLoader();


        // LOAD ALL 12 MODELS IN BATCHES

        console.log(
            "Beginning model loading..."
        );


        pageObjects =
            await loadAllModels(
                mindarThree,
                loader
            );


        // ENABLE INTERACTIONS

        enableModelInteraction(
            renderer,
            camera
        );


        // START CAMERA

        console.log(
            "Starting MindAR camera..."
        );


        await mindarThree.start();


        // START OPTIMIZED RENDERING LOOP

        startRenderingLoop(
            renderer,
            scene,
            camera
        );


        // FINAL STATUS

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


/* =========================================================
   17. DOM CONTENT LOADED
========================================================= */

document.addEventListener(
    "DOMContentLoaded",

    () => {

        startAR();

    }

);
