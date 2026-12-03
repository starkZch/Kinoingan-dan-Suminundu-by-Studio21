document.addEventListener("DOMContentLoaded", function () {

    const book = document.getElementById("book-cover");
    const container = document.getElementById("book-container");
    const shadow = document.getElementById("book-shadow");

    if (!book || !container || !shadow) return;

    let rotateX = 0;
    let rotateY = 0;

    // UPDATE SHADOW POSITION
    function updateShadow() {

        const flipped = book.classList.contains("is-flipped");

        const direction = flipped ? -1 : 1;

        const shadowX = (18 - rotateY * 0.45) * direction;
        const shadowY = 25 + rotateX * 0.35;

        const shadowScale =
            0.96 - (Math.abs(rotateX) + Math.abs(rotateY)) * 0.001;

        shadow.style.setProperty("--shadow-x", `${shadowX}px`);
        shadow.style.setProperty("--shadow-y", `${shadowY}px`);
        shadow.style.setProperty("--shadow-scale", shadowScale);
    }

    // MOUSE TILT
    book.addEventListener("mousemove", function (event) {

        const rect = book.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        rotateY = ((x - centerX) / centerX) * 20;
        rotateX = ((centerY - y) / centerY) * 20;

        book.style.transform =
            `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.04)`;

        updateShadow();

    });

    // RESET TILT
    book.addEventListener("mouseleave", function () {

        rotateX = 0;
        rotateY = 0;

        book.style.transform =
            "rotateX(0deg) rotateY(0deg) scale(1)";

        updateShadow();

    });

    // FLIP BOOK
    book.addEventListener("click", function () {

        book.classList.toggle("is-flipped");

        updateShadow();

    });

});