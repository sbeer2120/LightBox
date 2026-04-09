document.addEventListener("DOMContentLoaded", () => {

    const bars = [
        document.getElementById("hue1"),
        document.getElementById("hue2"),
        document.getElementById("hue3")
    ];

    const markers = [
        document.getElementById("marker1"),
        document.getElementById("marker2"),
        document.getElementById("marker3")
    ];

    const previews = [
        document.getElementById("preview1"),
        document.getElementById("preview2"),
        document.getElementById("preview3")
    ];

    const sliders = [
        document.getElementById("b1"),
        document.getElementById("b2"),
        document.getElementById("b3")
    ];

    let hues = [...initialHues];
    let brightness = [...initialBrightness];

    function updateMarker(i) {
        const bar = bars[i];
        const marker = markers[i];
        const x = (hues[i] / 360) * bar.offsetWidth;
        marker.style.left = `${x}px`;
    }

    function hsvToRgb(h) {
        let s = 1, v = 1;
        h /= 60;
        let c = v * s;
        let x = c * (1 - Math.abs(h % 2 - 1));
        let r=0,g=0,b=0;

        if (0 <= h && h < 1) { r=c; g=x; }
        else if (1 <= h && h < 2) { r=x; g=c; }
        else if (2 <= h && h < 3) { g=c; b=x; }
        else if (3 <= h && h < 4) { g=x; b=c; }
        else if (4 <= h && h < 5) { r=x; b=c; }
        else { r=c; b=x; }

        r = Math.round((r + (v - c)) * 255);
        g = Math.round((g + (v - c)) * 255);
        b = Math.round((b + (v - c)) * 255);

        return {r, g, b};
    }

    function updatePreview(i) {
        const b = brightness[i] / 100;

        if (b <= 0) {
            previews[i].style.backgroundColor = "rgb(0,0,0)";
            return;
        }

        const rgb = hsvToRgb(hues[i]);
        const r = Math.round(rgb.r * b);
        const g = Math.round(rgb.g * b);
        const b0 = Math.round(rgb.b * b);
        previews[i].style.backgroundColor = `rgb(${r},${g},${b0})`;
    }

    bars.forEach((bar, i) => {
        bar.addEventListener("click", (e) => {
            const rect = bar.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const hue = (x / rect.width) * 360;
            hues[i] = hue;

            updateMarker(i);
            updatePreview(i);

            fetch("/set_hue", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({led: i, hue: hue})
            });
        });
    });

    sliders.forEach((slider, i) => {
        slider.addEventListener("input", () => {
            brightness[i] = slider.value;
            updatePreview(i);

            fetch("/set_brightness", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({led: i, brightness: slider.value})
            });
        });
    });

    for (let i = 0; i < 3; i++) {
        updateMarker(i);
        updatePreview(i);
    }

    document.getElementById("start").onclick = () => {
        fetch("/start", {method: "POST"});
    };

    document.getElementById("stop").onclick = () => {
        fetch("/stop", {method: "POST"});
    };
});