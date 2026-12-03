
/* =====================================
   WEBSITE LANGUAGE TRANSLATION
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    const languageSelector = document.querySelector(".language-selector");

    const languageButtons = document.querySelectorAll(".language-option");

    const languageSelect = document.getElementById("language-select");


    /* =====================================
       TRANSLATION DICTIONARY
    ===================================== */

    const translations = {

        /* ENGLISH */

        en: {

            navScan: "Scan Now",
            navSynopsis: "Synopsis",
            navHow: "How To Use",
            navDigital: "Digital Storybook",

            heroEyebrowLine1: "A SABAH FOLKLORE TALE",
            heroEyebrowLine2: "TOLD IN AUGMENTED REALITY",
            heroAnd: "and",

            heroDescription: "Ready to dive into the legend of Kinoingan and Suminundu? Point your phone at the book and watch each page spring to life in 3D.",

            heroScan: "Start AR Scanning ⛶",
            hero3D: "No Book? View in 3D 🌿",


            /* SYNOPSIS */

            synopsisTitle: "Synopsis",

            synopsisSubtitle: "Misunderstanding breaks the peace, and a miracle raises Kinorungoi.",

            kinoinganDescription: "A powerful deity who possesses the ability to create the sky, clouds, and light, and is also a responsible, caring husband to Suminundu.",

            suminunduDescription: "A powerful deity capable of creating the land, rivers, mountains, plants, and all living things, as well as a prudent and honest wife to Kinoingan.",

            kondiuDescription: "A trustworthy and earnest eagle tasked with surveying the land to observe and gather the animals' responses to Kinoingan and Suminundu's creations.",

            storyOpening: `The world was originally just a flat expanse under the shade of the vast sky, the result of the great creation of the husband and wife couple, <em>Kinoingan and Suminundu.</em> However, that peace was threatened when the cries of animals demanded the balance of nature.`,

            storyEnding: `From a misunderstanding, an extraordinary miracle arose when energy and raindrops came together to raise an eternal landmark. This is the legendary story of how <em>Kinorungoi</em> was born from sacrifice and unity.`,


            /* HOW TO USE */

            howTitle: "Three steps. No app.",

            step1Title: "Pick a Language",

            step1Description: "Choose narration in English, Bahasa Melayu or Bahasa Dusun.",

            step2Title: "Allow the Camera",

            step2Description: "Tap \"Scan Now\" and allow camera access. Let your web browser handle everything.",

            step3Title: "Point at a Page",

            step3Description: "A 3D scene will appear on your screen and the story will be read aloud in your selected narration language. Drag to rotate and pinch to zoom.",

            howScan: "Scan Now",


            /* DIGITAL STORYBOOK */

            digitalTitle: "Digital Storybook",

            digitalSubtitle: "Come View Our Storybook Pages Digitally!",

            digitalDescription: "Turn each page and experience the legend through narration. You can also click <strong>pages 5 to 16</strong> to zoom in and <strong>scan the AR experience</strong>.",

            chooseNarration: "Choose Your Narration",

            prevPage: "← Previous",

            nextPage: "Next →",

            selectPage: "Select a Page",

            storyNarration: "Story Narration",

            replayNarration: "↻ Replay Narration",

            noNarration: "No narration available",

            pageLabel: "Page",


            /* FOOTER */

            footerMessage: "Behind every page is a shared effort. Thank you to our lecturer for the guidance and to our group members who contributed their time, creativity, and effort to bring this project to life.",

            footerCredits: "BACK TO TOP ↑"

        },


        /* BAHASA MELAYU */

        bm: {

            navScan: "Mula Imbas",

            navSynopsis: "Sinopsis",

            navHow: "Cara Penggunaan",

            navDigital: "Buku Cerita Digital",

            heroEyebrowLine1: "SEBUAH CERITA RAKYAT SABAH",
            heroEyebrowLine2: "DIPERSEMBAHKAN MELALUI REALITI TERIMBUH",

            heroAnd: "dan",

            heroDescription: "Bersedia untuk menyelami legenda Kinoingan dan Suminundu? Halakan telefon anda ke arah buku ini dan saksikan setiap halaman dihidupkan dalam bentuk 3D.",

            heroScan: "Mula Imbas AR ⛶",

            hero3D: "Tiada Buku? Lihat dalam 3D 🌿",


            /* SINOPSIS */

            synopsisTitle: "Sinopsis",

            synopsisSubtitle: "Salah faham memecahkan kedamaian, lalu satu keajaiban membentuk Kinorungoi.",

            kinoinganDescription: "Dewa yang berkuasa dan memiliki kebolehan mencipta langit, awan dan cahaya. Beliau juga merupakan suami yang bertanggungjawab dan penyayang kepada Suminundu.",

            suminunduDescription: "Dewi yang berkuasa dan mampu mencipta daratan, sungai, gunung, tumbuh-tumbuhan serta segala hidupan. Beliau juga merupakan isteri yang bijaksana dan jujur kepada Kinoingan.",

            kondiuDescription: "Seekor helang yang amanah dan bersungguh-sungguh, ditugaskan untuk meninjau bumi serta mengumpulkan maklum balas haiwan tentang ciptaan Kinoingan dan Suminundu.",

            storyOpening: `Pada asalnya, dunia hanyalah hamparan tanah yang rata di bawah naungan langit yang luas, hasil ciptaan agung pasangan suami isteri, <em>Kinoingan dan Suminundu.</em> Namun, kedamaian itu mula terancam apabila suara haiwan menuntut keseimbangan alam semula jadi.`,

            storyEnding: `Daripada satu salah faham, tercetuslah keajaiban luar biasa apabila tenaga dan titisan hujan bersatu untuk membentuk sebuah mercu tanda yang kekal. Inilah kisah legenda tentang bagaimana <em>Kinorungoi</em> terbentuk melalui pengorbanan dan perpaduan.`,


            /* CARA PENGGUNAAN */

            howTitle: "Tiga langkah. Tanpa aplikasi.",

            step1Title: "Pilih Bahasa",

            step1Description: "Pilih narasi dalam Bahasa Inggeris, Bahasa Melayu atau Bahasa Dusun.",

            step2Title: "Benarkan Akses Kamera",

            step2Description: "Tekan \"Mula Imbas\" dan benarkan akses kamera. Pelayar web anda akan menguruskan selebihnya.",

            step3Title: "Halakan ke Arah Halaman",

            step3Description: "Paparan 3D akan muncul pada skrin anda dan cerita akan dibacakan dalam bahasa narasi yang dipilih. Seret untuk memutar dan cubit untuk zum.",

            howScan: "Mula Imbas",


            /* BUKU CERITA DIGITAL */

            digitalTitle: "Buku Cerita Digital",

            digitalSubtitle: "Jom Lihat Halaman Buku Cerita Kami Secara Digital!",

            digitalDescription: "Selak setiap halaman dan hayati legenda ini melalui narasi. Anda juga boleh klik <strong>halaman 5 hingga 16</strong> untuk zum masuk dan <strong>mengimbas pengalaman AR</strong>.",

            chooseNarration: "Pilih Bahasa Narasi",

            prevPage: "← Sebelumnya",

            nextPage: "Seterusnya →",

            selectPage: "Pilih Halaman",

            storyNarration: "Penceritaan",

            replayNarration: "↻ Mainkan Semula Narasi",

            noNarration: "Tiada narasi tersedia",

            pageLabel: "Halaman",


            /* FOOTER */

            footerMessage: "Di sebalik setiap halaman, terdapat usaha bersama. Terima kasih kepada pensyarah kami atas segala tunjuk ajar dan kepada ahli kumpulan yang telah menyumbangkan masa, kreativiti dan usaha untuk menjayakan projek ini.",

            footerCredits: "KEMBALI KE ATAS ↑"

        }

    };


    /* =====================================
       APPLY TRANSLATIONS
    ===================================== */

    function applyLanguage(language) {

        const selectedTranslations = translations[language];

        if (!selectedTranslations) return;


        /* UPDATE PAGE LANGUAGE */

        document.documentElement.lang =
            language === "bm" ? "ms" : "en";


        /* TRANSLATE NORMAL TEXT */

        document.querySelectorAll("[data-i18n]").forEach(element => {

            const key = element.dataset.i18n;

            if (selectedTranslations[key] !== undefined) {

                element.textContent = selectedTranslations[key];

            }

        });


        /* TRANSLATE TEXT CONTAINING HTML */

        document.querySelectorAll("[data-i18n-html]").forEach(element => {

            const key = element.dataset.i18nHtml;

            if (selectedTranslations[key] !== undefined) {

                element.innerHTML = selectedTranslations[key];

            }

        });


        /* UPDATE LANGUAGE BUTTONS */

        languageButtons.forEach(button => {

            const isActive = button.dataset.lang === language;

            button.classList.toggle("active", isActive);

        });


        /* MOVE LANGUAGE SLIDER */

        languageSelector.classList.toggle("bm-active", language === "bm");


        /* UPDATE HIDDEN LANGUAGE SELECT */

        languageSelect.value = language;


        /* NOTIFY DIGITAL STORYBOOK */

        document.dispatchEvent(

            new CustomEvent("websiteLanguageChanged", {

                detail: { language: language }

            })

        );

    }


    /* =====================================
       LANGUAGE BUTTON EVENTS
    ===================================== */

    languageButtons.forEach(button => {

        button.addEventListener("click", function () {

            applyLanguage(this.dataset.lang);

        });

    });


    /* INITIAL LANGUAGE */

    applyLanguage("en");

});
