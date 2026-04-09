import threading
import time
import serial
from flask import Flask, render_template, request, jsonify

import audio_engine  # your existing audio capture module

app = Flask(__name__, static_url_path="/static")

import logging
log = logging.getLogger('werkzeug')
log.setLevel(logging.ERROR)

# ------------------------------------------------------------
# GLOBAL STATE
# ------------------------------------------------------------
NUM_LEDS = 3

state_lock = threading.Lock()

mode = "solid"  # "solid", "off", "audio_stable", etc.

global_hue = 180
global_brightness = 255
global_audio_threshold = 128

latest_audio_level = 0.0

audio_gain = 80.0
leds = [
    {
        "hue": global_hue,
        "brightness": global_brightness,
        "threshold": global_audio_threshold,
        "override": False,
    }
    for _ in range(NUM_LEDS)
]

# ------------------------------------------------------------
# SERIAL / ARDUINO
# ------------------------------------------------------------
SERIAL_PORT = "COM10"  # adjust as needed
BAUD_RATE = 115200

ser = None
try:
    ser = serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=0.1)
    print(f"Opened serial port {SERIAL_PORT} at {BAUD_RATE}")
except Exception as e:
    print(f"Could not open serial port {SERIAL_PORT}: {e}")
    ser = None


def send_to_arduino(payload: str):
    global ser
    if ser is None:
        return
    try:
        ser.write((payload + "\n").encode("utf-8"))
    except Exception as e:
        print(f"Serial write error: {e}")


def apply_all_leds():
    with state_lock:
        for i, led in enumerate(leds):
            h = int(led["hue"])
            b = int(led["brightness"])
            payload = f"L {i} {h} {b}"
            send_to_arduino(payload)

# ------------------------------------------------------------
# AUDIO LOOP (ONLY DRIVES LEDS IN AUDIO MODES)
# ------------------------------------------------------------
def audio_loop():
    global latest_audio_level

    while True:
        time.sleep(0.02)  # ~50 Hz

        with state_lock:
            current_mode = mode

        if current_mode.startswith("audio"):
            # Read audio level (already gain-scaled)
            level = audio_engine.get_audio_level() * 25.0
            latest_audio_level = level

            with state_lock:
                for led in leds:
                    thr = led["threshold"]

                    # Convert threshold (0–255) to audio level scale (0–80)
                    thr_level = (thr / 255.0) * 80.0

                    # Threshold gating
                    if level < thr_level:
                        led["brightness"] = 0
                        continue

                    # Curved brightness
                    brightness = ((level / 80.0) ** 2) * 255.0
                    brightness = max(0, min(255, brightness))
                    led["brightness"] = int(brightness)

                    # Mode-specific hue behavior
                    if current_mode == "audio_dynamic":
                        hue = (level / 80.0) * 359.0
                        led["hue"] = int(hue)

            apply_all_leds()

        else:
            time.sleep(0.05)


audio_thread = threading.Thread(target=audio_loop, daemon=True)
audio_thread.start()

# ------------------------------------------------------------
# ROUTES
# ------------------------------------------------------------
@app.route("/")
def index():
    return render_template(
        "index.html",
        num_leds=NUM_LEDS,
        initial_mode=mode,
        global_hue=global_hue,
        global_brightness=global_brightness,
        global_audio_threshold=global_audio_threshold,
    )


@app.route("/set_mode", methods=["POST"])
def set_mode():
    global mode
    value = request.form.get("value", "solid")
    with state_lock:
        mode = value
    return ("", 200)


@app.route("/set_global_hue", methods=["POST"])
def set_global_hue():
    global global_hue
    value = int(request.form.get("value", 180))
    value = max(0, min(359, value))
    with state_lock:
        global_hue = value
        for led in leds:
            led["hue"] = global_hue
            led["override"] = False
    apply_all_leds()
    return ("", 200)


@app.route("/set_global_brightness", methods=["POST"])
def set_global_brightness():
    global global_brightness
    value = int(request.form.get("value", 255))
    value = max(0, min(255, value))
    with state_lock:
        global_brightness = value
        for led in leds:
            led["brightness"] = global_brightness
            led["override"] = False
    apply_all_leds()
    return ("", 200)


@app.route("/set_global_audio_threshold", methods=["POST"])
def set_global_audio_threshold():
    global global_audio_threshold
    value = int(request.form.get("value", 128))
    value = max(0, min(255, value))
    with state_lock:
        global_audio_threshold = value
        for led in leds:
            led["threshold"] = global_audio_threshold
    return ("", 200)


@app.route("/set_led_hue", methods=["POST"])
def set_led_hue():
    index = int(request.form.get("index", 0))
    value = int(request.form.get("value", 180))
    value = max(0, min(359, value))
    with state_lock:
        if 0 <= index < NUM_LEDS:
            leds[index]["hue"] = value
            leds[index]["override"] = True
    apply_all_leds()
    return ("", 200)


@app.route("/set_led_brightness", methods=["POST"])
def set_led_brightness():
    index = int(request.form.get("index", 0))
    value = int(request.form.get("value", 255))
    value = max(0, min(255, value))
    with state_lock:
        if 0 <= index < NUM_LEDS:
            leds[index]["brightness"] = value
            leds[index]["override"] = True
    apply_all_leds()
    return ("", 200)


@app.route("/set_led_threshold", methods=["POST"])
def set_led_threshold():
    index = int(request.form.get("index", 0))
    value = int(request.form.get("value", 128))
    value = max(0, min(255, value))
    with state_lock:
        if 0 <= index < NUM_LEDS:
            leds[index]["threshold"] = value
    return ("", 200)


@app.route("/start_animation", methods=["POST"])
def start_animation():
    send_to_arduino("ANIM START")
    return ("", 200)


@app.route("/stop_animation", methods=["POST"])
def stop_animation():
    send_to_arduino("ANIM STOP")
    return ("", 200)


@app.route("/audio_status", methods=["GET"])
def audio_status():
    with state_lock:
        data = {
            "mode": mode,
            "level": latest_audio_level,
            "audio_gain": audio_gain,   # <-- move here
            "leds": [
                {
                    "hue": led["hue"],
                    "brightness": led["brightness"],
                    "threshold": led["threshold"],
                    "override": led["override"],
                }
                for led in leds
            ],
        }
    return jsonify(data)

@app.route("/set_audio_gain", methods=["POST"])
def set_audio_gain():
    global audio_gain
    value = float(request.form.get("value", 80))
    value = max(1.0, min(200.0, value))
    audio_gain = value                 # <-- add this
    audio_engine.set_gain(value)
    return ("", 200)


if __name__ == "__main__":
    audio_engine.start_audio_engine()   # <-- REQUIRED
    print("Audio engine: started device 0")
    app.run(host="0.0.0.0", port=5000, debug=False)