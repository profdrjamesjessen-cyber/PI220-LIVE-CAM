
/* =========================================================
   PI220 LIVE CAM — APP-001
   ADAPTIVE LAYOUT ENGINE
   Version 001
   ========================================================= */

(() => {
    "use strict";

    const app = document.querySelector(".app-shell");

    if (!app) {
        console.error(
            "[PI220 Layout] Application root .app-shell not found."
        );
        return;
    }

    const root = document.documentElement;

    let observer = null;
    let lastWidth = -1;
    let lastHeight = -1;
    let lastMode = "";

    /*
     * LAYOUT CLASSIFICATION
     *
     * MOBILE  : narrow application viewport
     * COMPACT : desktop-width viewport with limited height
     * DESKTOP : standard desktop workspace
     */

    function detectMode(width, height) {
        if (width <= 760) {
            return "mobile";
        }

        if (height <= 620) {
            return "compact";
        }

        return "desktop";
    }

    /*
     * DIMENSION UPDATE
     */

    function updateLayout(width, height) {
        width = Math.round(width);
        height = Math.round(height);

        if (width <= 0 || height <= 0) {
            return;
        }

        const mode = detectMode(width, height);
        const modeChanged = mode !== lastMode;

        if (
            width === lastWidth &&
            height === lastHeight &&
            mode === lastMode
        ) {
            return;
        }

        lastWidth = width;
        lastHeight = height;
        lastMode = mode;

        /* Publish layout state */

        app.dataset.layout = mode;
        root.dataset.pi220Layout = mode;

        /* Publish actual application dimensions */

        app.style.setProperty(
            "--app-width",
            `${width}px`
        );

        app.style.setProperty(
            "--app-height",
            `${height}px`
        );

        /* Diagnostic output only when the mode changes */

        if (modeChanged) {
            console.info(
                `[PI220 Layout] ${mode.toUpperCase()} | ` +
                `${width} × ${height}px`
            );
        }
    }

    /*
     * INITIAL MEASUREMENT
     */

    function measure() {
        const rect = app.getBoundingClientRect();

        updateLayout(
            rect.width,
            rect.height
        );
    }

    /*
     * RESPONSIVE OBSERVATION
     */

    if ("ResizeObserver" in window) {
        observer = new ResizeObserver(entries => {
            const entry = entries[0];

            if (!entry) {
                return;
            }

            updateLayout(
                entry.contentRect.width,
                entry.contentRect.height
            );
        });

        observer.observe(app);

    } else {
        /* Fallback for older browsers */

        window.addEventListener(
            "resize",
            measure,
            { passive: true }
        );
    }

    /*
     * ENVIRONMENT EVENTS
     */

    window.addEventListener(
        "orientationchange",
        measure,
        { passive: true }
    );

    window.addEventListener(
        "pageshow",
        measure
    );

    document.addEventListener(
        "visibilitychange",
        () => {
            if (!document.hidden) {
                measure();
            }
        }
    );

    /*
     * INITIALIZE
     */

    measure();

    console.info(
        "[PI220 Layout] Adaptive layout engine initialized."
    );

})();
