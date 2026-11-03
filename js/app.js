
/* =====================================================
   PI220 LIVE CAM
   APPLICATION 001 — CAMERA ENGINE
   VERSION 0.2
===================================================== */

(function () {
    "use strict";


    // =================================================
    // INTERFACE ELEMENTS
    // =================================================

    const video = document.getElementById("cameraVideo");
    const videoFrame = document.getElementById("videoFrame");
    const placeholder = document.getElementById("placeholder");

    const startButton = document.getElementById("startButton");
    const stopButton = document.getElementById("stopButton");

    const cameraSelect = document.getElementById("cameraSelect");
    const fullscreenButton = document.getElementById("fullscreenButton");

    const tacticalToggle = document.getElementById("tacticalToggle");
    const nightVisionToggle = document.getElementById("nightVisionToggle");

    const statusDot = document.getElementById("statusDot");
    const statusText = document.getElementById("statusText");

    const message = document.getElementById("message");


    // =================================================
    // CAMERA STATE
    // =================================================

    let cameraStream = null;


    // =================================================
    // STATUS INTERFACE
    // =================================================

    function updateInterface(isActive) {

        statusDot.className = isActive
            ? "status-dot live"
            : "status-dot";

        statusText.textContent = isActive
            ? "CAMERA LIVE"
            : "CAMERA OFF";

        video.className = isActive
            ? "active"
            : "";

        placeholder.style.display = isActive
            ? "none"
            : "block";

        startButton.disabled = isActive;
        stopButton.disabled = !isActive;
        cameraSelect.disabled = !isActive;

        videoFrame.classList.toggle("live", isActive);
    }


    // =================================================
    // CAMERA DISCOVERY
    // =================================================

    async function listCameras() {

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.enumerateDevices) {

            return;
        }

        try {

            const devices =
                await navigator.mediaDevices.enumerateDevices();

            const cameras = devices.filter(function (device) {
                return device.kind === "videoinput";
            });

            const currentValue = cameraSelect.value;

            cameraSelect.innerHTML = "";

            if (cameras.length === 0) {

                const option = document.createElement("option");

                option.value = "";
                option.textContent = "No camera detected";

                cameraSelect.appendChild(option);

                return;
            }

            cameras.forEach(function (camera, index) {

                const option = document.createElement("option");

                option.value = camera.deviceId;

                option.textContent = camera.label ||
                    "Camera " + (index + 1);

                cameraSelect.appendChild(option);

            });

            if (currentValue) {

                const matchingOption =
                    Array.from(cameraSelect.options).find(function (option) {
                        return option.value === currentValue;
                    });

                if (matchingOption) {
                    cameraSelect.value = currentValue;
                }
            }

        } catch (error) {

            console.error(
                "[PI220 LIVE CAM] Camera discovery failed:",
                error
            );

        }
    }


    // =================================================
    // START CAMERA
    // =================================================

    async function startCamera(deviceId) {

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {

            message.textContent =
                "Camera unavailable. Use HTTPS or localhost with a supported browser.";

            return;
        }

        startButton.disabled = true;

        message.textContent = "Requesting camera access...";

        try {

            // Stop any existing camera stream first.
            if (cameraStream) {

                cameraStream.getTracks().forEach(function (track) {
                    track.stop();
                });

                cameraStream = null;
            }

            const videoConstraints = deviceId
                ? {
                    deviceId: {
                        exact: deviceId
                    }
                }
                : true;

            cameraStream =
                await navigator.mediaDevices.getUserMedia({

                    video: videoConstraints,
                    audio: false

                });

            video.srcObject = cameraStream;

            await video.play();

            updateInterface(true);

            message.textContent =
                "Camera connected. Local preview active.";

            await listCameras();

            // Select the active camera where possible.
            const activeTrack =
                cameraStream.getVideoTracks()[0];

            if (activeTrack) {

                const settings = activeTrack.getSettings
                    ? activeTrack.getSettings()
                    : {};

                if (settings.deviceId) {
                    cameraSelect.value = settings.deviceId;
                }
            }

            console.log(
                "[PI220 LIVE CAM] Camera successfully initialized."
            );

        } catch (error) {

            console.error(
                "[PI220 LIVE CAM] Camera initialization failed:",
                error
            );

            if (cameraStream) {

                cameraStream.getTracks().forEach(function (track) {
                    track.stop();
                });

                cameraStream = null;
            }

            video.srcObject = null;

            updateInterface(false);

            if (error.name === "NotAllowedError" ||
                error.name === "PermissionDeniedError") {

                message.textContent =
                    "Camera permission denied. Allow camera access in your browser settings.";

            } else if (error.name === "NotFoundError" ||
                       error.name === "DevicesNotFoundError") {

                message.textContent =
                    "No compatible camera was found.";

            } else if (error.name === "NotReadableError" ||
                       error.name === "TrackStartError") {

                message.textContent =
                    "Camera is unavailable or being used by another application.";

            } else if (error.name === "OverconstrainedError") {

                message.textContent =
                    "The selected camera is unavailable. Try another camera.";

            } else {

                message.textContent =
                    "Unable to start the camera. Check browser permissions and connection security.";
            }
        }
    }


    // =================================================
    // STOP CAMERA
    // =================================================

    function stopCamera() {

        if (cameraStream) {

            cameraStream.getTracks().forEach(function (track) {
                track.stop();
            });

            cameraStream = null;
        }

        video.srcObject = null;

        updateInterface(false);

        message.textContent =
            "Camera stopped. Local preview disabled.";

        console.log(
            "[PI220 LIVE CAM] Camera stopped successfully."
        );
    }


    // =================================================
    // CAMERA SELECTION
    // =================================================

    cameraSelect.addEventListener("change", function () {

        if (cameraStream && cameraSelect.value) {

            startCamera(cameraSelect.value);
        }

    });


    // =================================================
    // FULLSCREEN CONTROL
    // =================================================

    fullscreenButton.addEventListener("click", async function () {

        try {

            if (document.fullscreenElement) {

                await document.exitFullscreen();

            } else if (videoFrame.requestFullscreen) {

                await videoFrame.requestFullscreen();

            } else {

                message.textContent =
                    "Fullscreen is not supported by this browser.";
            }

        } catch (error) {

            message.textContent =
                "Unable to activate fullscreen mode.";

            console.error(
                "[PI220 LIVE CAM] Fullscreen error:",
                error
            );
        }

    });


    // =================================================
    // TACTICAL GRID CONTROL
    // =================================================

    tacticalToggle.addEventListener("click", function () {

        const disabled =
            videoFrame.classList.toggle("grid-disabled");

        tacticalToggle.textContent =
            disabled ? "GRID: OFF" : "GRID: ON";

    });


    // =================================================
    // NIGHT VISION CONTROL
    // =================================================

    nightVisionToggle.addEventListener("click", function () {

        const enabled =
            videoFrame.classList.toggle("night-vision");

        nightVisionToggle.textContent =
            enabled
                ? "NIGHT VISION: ON"
                : "NIGHT VISION: OFF";

    });


    // =================================================
    // BUTTON EVENTS
    // =================================================

    startButton.addEventListener("click", function () {

        startCamera(cameraSelect.value || null);

    });

    stopButton.addEventListener("click", stopCamera);


    // =================================================
    // INITIALIZATION
    // =================================================

    updateInterface(false);

    if (!window.isSecureContext) {

        message.textContent =
            "Secure connection required. Use localhost or HTTPS.";

    }

    console.log(
        "[PI220 LIVE CAM] Camera engine initialized successfully."
    );

})();
