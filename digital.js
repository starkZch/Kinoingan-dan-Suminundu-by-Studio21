
/* =====================================
   DIGITAL STORYBOOK READER
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================
       READER SETTINGS
    ===================================== */

    const totalPages = 18;

    let currentPage = 1;
    let currentLanguage = "en";
    let websiteLanguage = "en";

    const pageImage = document.getElementById("storybook-page");
    const currentPageText = document.getElementById("current-page");

    const previousButton = document.getElementById("previous-page");
    const nextButton = document.getElementById("next-page");

    const pageList = document.getElementById("digital-page-list");

    const languageSelect = document.getElementById("narration-language");
    const audio = document.getElementById("storybook-audio");

    const audioLanguageLabel = document.getElementById("audio-language-label");
    const replayButton = document.getElementById("replay-audio");

    /* FULLSCREEN ELEMENTS */

    const zoomOverlay = document.getElementById("page-zoom-overlay");
    const zoomedPage = document.getElementById("zoomed-page");
    const zoomClose = document.getElementById("zoom-close");
    const zoomPageNumber = document.getElementById("zoom-page-number");


    /* =====================================
       LANGUAGE LABELS
    ===================================== */

    const narrationLanguageNames = {
        en: "English",
        bm: "Bahasa Melayu",
        dusun: "Bahasa Dusun"
    };

    const websiteLabels = {
        en: {
            page: "Page",
            noNarration: "No narration available",
            pageAlt: "Storybook page",
            goToPage: "Go to page"
        },

        bm: {
            page: "Halaman",
            noNarration: "Tiada narasi tersedia",
            pageAlt: "Halaman buku cerita",
            goToPage: "Pergi ke halaman"
        }
    };


    /* =====================================
       UPDATE AUDIO LABEL
    ===================================== */

    function updateAudioLabel() {

        const pageNumber = String(currentPage).padStart(2, "0");
        const labels = websiteLabels[websiteLanguage];

        if (currentPage >= 5 && currentPage <= 16) {

            audioLanguageLabel.textContent =
                `${narrationLanguageNames[currentLanguage]} · ${labels.page} ${pageNumber}`;

        } else {

            audioLanguageLabel.textContent =
                `${labels.noNarration} · ${labels.page} ${pageNumber}`;

        }
    }


    /* =====================================
       UPDATE ZOOM PAGE NUMBER
    ===================================== */

    function updateZoomPageNumber() {

        const pageNumber = String(currentPage).padStart(2, "0");
        const labels = websiteLabels[websiteLanguage];

        zoomPageNumber.textContent =
            `${labels.page} ${pageNumber} / ${totalPages}`;
    }


    /* =====================================
       UPDATE PAGE
    ===================================== */

    function updatePage() {

        pageImage.src = `assets/storybook/${currentPage}.png`;

        pageImage.alt =
            `${websiteLabels[websiteLanguage].pageAlt} ${currentPage}`;

        currentPageText.textContent =
            String(currentPage).padStart(2, "0");

        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;

        updatePageButtons();
        updateAudio();
        updateZoomPageNumber();
    }


    /* =====================================
       UPDATE AUDIO
       Narration only on Pages 5–16
    ===================================== */

    function updateAudio() {

        const hasNarration = currentPage >= 5 && currentPage <= 16;

        // Stop the previous narration
        audio.pause();
        audio.currentTime = 0;

        if (hasNarration) {

            // Page 5 = Audio 1
            // Page 16 = Audio 12
            const audioNumber = currentPage - 4;

            audio.src =
                `assets/audio/${currentLanguage}/${audioNumber}.mp3`;

            audio.load();

            audio.style.display = "block";

            replayButton.hidden = false;

        } else {

            // Remove narration on Pages 1–4 and 17–18
            audio.removeAttribute("src");
            audio.load();

            audio.style.display = "none";

            // Hide replay button
            replayButton.hidden = true;
        }

        updateAudioLabel();
    }


    /* =====================================
       CREATE PAGE BUTTONS
    ===================================== */

    function createPageButtons() {

        pageList.innerHTML = "";

        for (let i = 1; i <= totalPages; i++) {

            const button = document.createElement("button");

            button.type = "button";

            button.textContent =
                String(i).padStart(2, "0");

            button.setAttribute(
                "aria-label",
                `${websiteLabels[websiteLanguage].goToPage} ${i}`
            );

            button.addEventListener("click", function () {

                currentPage = i;
                updatePage();

            });

            pageList.appendChild(button);
        }

        updatePageButtons();
    }


    /* =====================================
       HIGHLIGHT SELECTED PAGE
    ===================================== */

    function updatePageButtons() {

        const buttons = pageList.querySelectorAll("button");

        buttons.forEach((button, index) => {

            const isActive = index + 1 === currentPage;

            button.classList.toggle("active", isActive);

            button.setAttribute(
                "aria-label",
                `${websiteLabels[websiteLanguage].goToPage} ${index + 1}`
            );

            if (isActive) {

                button.setAttribute("aria-current", "page");

            } else {

                button.removeAttribute("aria-current");
            }
        });
    }


    /* =====================================
       PREVIOUS PAGE
    ===================================== */

    previousButton.addEventListener("click", function () {

        if (currentPage > 1) {

            currentPage--;
            updatePage();
        }
    });


    /* =====================================
       NEXT PAGE
    ===================================== */

    nextButton.addEventListener("click", function () {

        if (currentPage < totalPages) {

            currentPage++;
            updatePage();
        }
    });


    /* =====================================
       CHANGE NARRATION LANGUAGE
    ===================================== */

    languageSelect.addEventListener("change", function () {

        currentLanguage = languageSelect.value;

        updateAudio();
    });


    /* =====================================
       REPLAY NARRATION
    ===================================== */

    replayButton.addEventListener("click", function () {

        if (currentPage < 5 || currentPage > 16) {
            return;
        }

        audio.currentTime = 0;

        audio.play().catch(error => {

            console.log(
                "Audio playback could not start:",
                error
            );

        });
    });


    /* =====================================
       WEBSITE LANGUAGE CHANGE
       EN / BM toggle from language.js
    ===================================== */

    document.addEventListener("websiteLanguageChanged", function (event) {

        websiteLanguage = event.detail.language;

        updateAudioLabel();
        updateZoomPageNumber();
        updatePageButtons();

        pageImage.alt =
            `${websiteLabels[websiteLanguage].pageAlt} ${currentPage}`;
    });


    /* =====================================
       FULLSCREEN PAGE ZOOM
    ===================================== */

    /* OPEN ZOOM */

    pageImage.addEventListener("click", function () {

        zoomedPage.src = pageImage.src;
        zoomedPage.alt = pageImage.alt;

        updateZoomPageNumber();

        zoomOverlay.classList.add("active");

        document.body.style.overflow = "hidden";
    });


    /* CLOSE ZOOM */

    function closePageZoom() {

        zoomOverlay.classList.remove("active");

        document.body.style.overflow = "";
    }


    /* CLOSE BUTTON */

    zoomClose.addEventListener("click", closePageZoom);


    /* CLICK OUTSIDE THE PAGE */

    zoomOverlay.addEventListener("click", function (event) {

        if (event.target === zoomOverlay) {

            closePageZoom();
        }
    });


    /* ESCAPE KEY */

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            zoomOverlay.classList.contains("active")
        ) {

            closePageZoom();
        }
    });


    /* =====================================
       INITIALISE READER
    ===================================== */

    createPageButtons();

    updatePage();

});
