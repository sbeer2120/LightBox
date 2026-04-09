// ------------------------------------------------------------
// GLOBAL STATE
// ------------------------------------------------------------
let ledControls = [];
let isUserAdjustingGain = false;



// ------------------------------------------------------------
// CREATE LED CONTROLS
// ------------------------------------------------------------
function createLedControls(numLeds) {
    const container = document.getElementById("led-container");
    container.innerHTML = "";
    ledControls = [];

    for (let i = 0; i < NUM_LEDS; i++) {
        const block = document.createElement("div");
        block.className = "led-block";

        const title = document.createElement("h3");
        title.textContent = `LED ${i}`;
        block.appendChild(title);

        // HUE ROW
        const hueRow = document.createElement("div");
        hueRow.className = "led-row";

        const hueLabel = document.createElement("label");
        hueLabel.textContent = "Hue";
        hueRow.appendChild(hueLabel);

        const hueSlider = document.createElement("input");
        hueSlider.type = "range";
        hueSlider.min = "0";
        hueSlider.max = "359";
        hueSlider.value = "180";
        hueSlider.className = "hue-slider";
        hueRow.appendChild(hueSlider);

        const hueVal = document.createElement("span");
        hueVal.className = "value-label";
        hueVal.textContent = "180";
        hueRow.appendChild(hueVal);

        block.appendChild(hueRow);

        // BRIGHTNESS ROW
        const briRow = document.createElement("div");
        briRow.className = "led-row";

        const briLabel = document.createElement("label");
        briLabel.textContent = "Brightness";
        briRow.appendChild(briLabel);

        const briSlider = document.createElement("input");
        briSlider.type = "range";
        briSlider.min = "0";
        briSlider.max = "255";
        briSlider.value = "255";
        briRow.appendChild(briSlider);

        const briVal = document.createElement("span");
        briVal.className = "value-label";
        briVal.textContent = "255";
        briRow.appendChild(briVal);

        block.appendChild(briRow);

        // THRESHOLD ROW
        const thrRow = document.createElement("div");
        thrRow.className = "led-row";

        const thrLabel = document.createElement("label");
        thrLabel.textContent = "Threshold";
        thrRow.appendChild(thrLabel);

        const thrContainer = document.createElement("div");
        thrContainer.className = "threshold-container";

        const thrBar = document.createElement("div");
        thrBar.className = "threshold-bar led";
        thrContainer.appendChild(thrBar);

        const thrSlider = document.createElement("input");
        thrSlider.type = "range";
        thrSlider.min = "0";
        thrSlider.max = "255";
        thrSlider.value = "128";
        thrContainer.appendChild(thrSlider);

        thrRow.appendChild(thrContainer);

        const thrVal = document.createElement("span");
        thrVal.className = "value-label";
        thrVal.textContent = "128";
        thrRow.appendChild(thrVal);

        block.appendChild(thrRow);

        container.appendChild(block);

        ledControls.push({
            index: i,
            hueSlider,
            hueVal,
            briSlider,
            briVal,
            thrSlider,
            thrVal,
            thrBar
        });

        // EVENTS
        hueSlider.addEventListener("input", () => {
            const v = parseInt(hueSlider.value, 10) || 0;
            hueVal.textContent = v;
        });

        hueSlider.addEventListener("change", () => {
            const v = parseInt(hueSlider.value, 10) || 0;
            hueVal.textContent = v;
            sendLedHue(i, v);
        });

        briSlider.addEventListener("input", () => {
            const v = parseInt(briSlider.value, 10) || 0;
            briVal.textContent = v;
        });

        briSlider.addEventListener("change", () => {
            const v = parseInt(briSlider.value, 10) || 0;
            briVal.textContent = v;
            sendLedBrightness(i, v);
        });

        thrSlider.addEventListener("input", () => {
            const v = parseInt(thrSlider.value, 10) || 0;
            thrVal.textContent = v;
        });

        thrSlider.addEventListener("change", () => {
            const v = parseInt(thrSlider.value, 10) || 0;
            thrVal.textContent = v;
            sendLedThreshold(i, v);
        });
    }
}

// ------------------------------------------------------------
// AJAX HELPERS (FORM POSTS, MATCHING server.py)
// ------------------------------------------------------------
function postForm(url, data) {
    const formData = new URLSearchParams();
    for (const [k, v] of Object.entries(data)) {
        formData.append(k, v);
    }
    return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString()
    });
}

// ------------------------------------------------------------
// LED COMMANDS
// ------------------------------------------------------------
function sendLedHue(index, value) {
    postForm("/set_led_hue", { index, value });
}

function sendLedBrightness(index, value) {
    postForm("/set_led_brightness", { index, value });
}

function sendLedThreshold(index, value) {
    postForm("/set_led_threshold", { index, value });
}

function sendGlobalBrightness(value) {
    postForm("/set_global_brightness", { value });
}

function sendGlobalHue(value) {
    postForm("/set_global_hue", { value });
}

function sendGlobalAudioThreshold(value) {
    postForm("/set_global_audio_threshold", { value });
}

function sendMode(value) {
    postForm("/set_mode", { value });
}

function startAnimation() {
    postForm("/start_animation", {});
}

function stopAnimation() {
    postForm("/stop_animation", {});
}

// ------------------------------------------------------------
// AUDIO POLLING (USING /audio_status)
// ------------------------------------------------------------
function pollAudioStatus() {
    fetch("/audio_status")
        .then(r => r.json())
        .then(data => {
            const level = data.level || 0;
            if (!isUserAdjustingGain && data.audio_gain !== undefined) {
   		 const ag = document.getElementById("audio-gain");
                 if (ag) ag.value = data.audio_gain;
            }

            const leds = data.leds || [];

            // Animate audio slider track
	    const thrSlider = document.getElementById("global-audio-threshold");
	    if (thrSlider) {
    		const pct = Math.max(0, Math.min(100, (level / 80) * 100));
   		thrSlider.style.setProperty(
       		 "--audio-track",
        		`linear-gradient(to right, #00ff66 ${pct}%, #000 ${pct}%)`
    		);
	    }


            // Per-LED visual state (do NOT fight user overrides)
            for (let i = 0; i < ledControls.length; i++) {
                const ctrl = ledControls[i];
                const ledState = leds[i] || {};

                const hue = ledState.hue != null
                    ? ledState.hue
                    : parseInt(ctrl.hueSlider.value, 10) || 0;

                const bri = ledState.brightness != null
                    ? ledState.brightness
                    : parseInt(ctrl.briSlider.value, 10) || 0;

                const thr = ledState.threshold != null
                    ? ledState.threshold
                    : parseInt(ctrl.thrSlider.value, 10) || 0;

                const override = !!ledState.override;

                // Only sync hue/brightness from server if NOT overridden
                if (!override) {
                    ctrl.hueSlider.value = hue;
                    ctrl.hueVal.textContent = hue;

                    ctrl.briSlider.value = bri;
                    ctrl.briVal.textContent = bri;
                }

                // Threshold always reflects server state
                ctrl.thrSlider.value = thr;
                ctrl.thrVal.textContent = thr;

                const thrPct = Math.max(0, Math.min(100, (thr / 255) * 100));
                ctrl.thrBar.style.width = thrPct + "%";
                ctrl.thrBar.style.background =
                    `linear-gradient(to right, #000, hsl(${hue}, 100%, 50%))`;
            }

            const currentMode = document.getElementById("mode-select").value;
            if (currentMode.startsWith("audio")) {
                setTimeout(pollAudioStatus, 80);
            } else {
                setTimeout(conditionalAudioPoll, 200);
            }
        })
        .catch(() => {
            const currentMode = document.getElementById("mode-select").value;
            if (currentMode.startsWith("audio")) {
                setTimeout(pollAudioStatus, 200);
            } else {
                setTimeout(conditionalAudioPoll, 200);
            }
        });
}

function conditionalAudioPoll() {
    const mode = document.getElementById("mode-select").value;

    if (mode.startsWith("audio")) {
        pollAudioStatus();
    } else {
        const fill = document.getElementById("global-audio-level-fill");
        if (fill) fill.style.width = "0%";
        setTimeout(conditionalAudioPoll, 200);
    }
}

// ------------------------------------------------------------
// INITIALIZATION
// ------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    const numLeds = typeof NUM_LEDS !== "undefined" && NUM_LEDS ? NUM_LEDS : 8;
    createLedControls(numLeds);

    // Global Brightness
    const gb = document.getElementById("global-brightness");
    if (gb) {
        gb.addEventListener("input", () => {
            const v = parseInt(gb.value, 10) || 0;
            ledControls.forEach(ctrl => {
                ctrl.briSlider.value = v;
                ctrl.briSlider.dispatchEvent(new Event("input"));
            });
        });

        gb.addEventListener("change", () => {
            const v = parseInt(gb.value, 10) || 0;
            sendGlobalBrightness(v);
            ledControls.forEach(ctrl => {
                ctrl.briSlider.value = v;
                ctrl.briSlider.dispatchEvent(new Event("input"));
            });
        });
    }
    // Audio Gain
    const ag = document.getElementById("audio-gain");
    if (ag) {
        ag.addEventListener("mousedown", () => isUserAdjustingGain = true);
        ag.addEventListener("mouseup", () => isUserAdjustingGain = false);
        ag.addEventListener("touchstart", () => isUserAdjustingGain = true);
        ag.addEventListener("touchend", () => isUserAdjustingGain = false);

        ag.addEventListener("input", () => {
            const v = parseFloat(ag.value) || 1;
            postForm("/set_audio_gain", { value: v });
        });
    }
    // Global Hue
    const gh = document.getElementById("global-hue");
    if (gh) {
        gh.addEventListener("input", () => {
            const v = parseInt(gh.value, 10) || 0;
            ledControls.forEach(ctrl => {
                ctrl.hueSlider.value = v;
                ctrl.hueSlider.dispatchEvent(new Event("input"));
            });
        });

        gh.addEventListener("change", () => {
            const v = parseInt(gh.value, 10) || 0;
            sendGlobalHue(v);
            ledControls.forEach(ctrl => {
                ctrl.hueSlider.value = v;
                ctrl.hueSlider.dispatchEvent(new Event("input"));
            });
        });
    }

    // Global Audio Threshold
    const gat = document.getElementById("global-audio-threshold");
    if (gat) {
        gat.addEventListener("input", () => {
            const v = parseInt(gat.value, 10) || 0;
            ledControls.forEach(ctrl => {
                ctrl.thrSlider.value = v;
                ctrl.thrSlider.dispatchEvent(new Event("input"));
            });
        });

        gat.addEventListener("change", () => {
            const v = parseInt(gat.value, 10) || 0;
            sendGlobalAudioThreshold(v);
            ledControls.forEach(ctrl => {
                ctrl.thrSlider.value = v;
                ctrl.thrSlider.dispatchEvent(new Event("input"));
            });
        });
    }

    // Mode select
    const modeSelect = document.getElementById("mode-select");
    if (modeSelect) {
        modeSelect.addEventListener("change", () => {
            const mode = modeSelect.value;
            sendMode(mode);
            conditionalAudioPoll();
        });
    }

    // Animation buttons
    const startBtn = document.getElementById("start-animation");
    const stopBtn = document.getElementById("stop-animation");
    if (startBtn) startBtn.addEventListener("click", startAnimation);
    if (stopBtn) stopBtn.addEventListener("click", stopAnimation);

    // Start audio polling logic
    conditionalAudioPoll();
});