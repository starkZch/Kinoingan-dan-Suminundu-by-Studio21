
/* =========================================
   KINOINGAN & SUMINUNDU
   NARRATION LANGUAGE SELECTION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const languageCards = document.querySelectorAll(".language-card");

    languageCards.forEach(function (card) {

        card.addEventListener("click", function () {

            const selectedLanguage = card.dataset.language;

            // Navigate to AR scanner with selected language
            window.location.href = `scan.html?lang=${selectedLanguage}`;

        });

    });

});