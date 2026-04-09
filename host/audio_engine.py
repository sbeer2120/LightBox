# ------------------------------------------------------------
# audio_engine.py — Step‑4H
# Audio engine runs in the same process as app.py
# Provides:
#   - list_audio_devices()
#   - set_audio_device(index)
#   - get_audio_level()
#   - start_audio_engine()
# ------------------------------------------------------------

import sounddevice as sd
import numpy as np
import threading

# Thread-safe audio level storage
_audio_level = 0.0
_audio_lock = threading.Lock()
audio_gain = 80.0   # <-- ADD THIS HERE

# Active audio stream
_audio_stream = None
_active_device_index = None



# Smoothing factor (Option 2: light smoothing)
SMOOTHING = 0.2  # 0.0 = raw, 1.0 = very slow


_audio_peak = 0.0
# Envelope smoothing: fast attack, slower release
PEAK_ATTACK = 0.3    # lower = faster attack
PEAK_RELEASE = 0.92  # closer to 1 = slower release

# Optional debug flag while testing
DEBUG_AUDIO = False



# ------------------------------------------------------------
# Enumerate audio input devices
# ------------------------------------------------------------
def list_audio_devices():
    devices = sd.query_devices()
    input_devices = []

    for i, dev in enumerate(devices):
        if dev["max_input_channels"] > 0:
            input_devices.append({
                "index": i,
                "name": dev["name"],
                "channels": dev["max_input_channels"]
            })

    return input_devices

def set_gain(value):
    global audio_gain
    audio_gain = float(value)




# ------------------------------------------------------------
# Audio callback
# ------------------------------------------------------------
def _audio_callback(indata, frames, time, status):
    global _audio_level, audio_gain, _audio_peak

    if status:
        print("Audio status:", status)

    # RMS (existing)
    rms = float(np.sqrt(np.mean(indata**2)))

    # Block peak (absolute max)
    block_peak = float(np.max(np.abs(indata)))

    with _audio_lock:
        boosted = rms * audio_gain
        smoothed = (SMOOTHING * _audio_level) + ((1.0 - SMOOTHING) * boosted)
        _audio_level = min(smoothed, 80.0)

        # Envelope / peak detector
        if block_peak > _audio_peak:
            _audio_peak = (PEAK_ATTACK * _audio_peak) + ((1.0 - PEAK_ATTACK) * block_peak)
        else:
            _audio_peak = (PEAK_RELEASE * _audio_peak) + ((1.0 - PEAK_RELEASE) * block_peak)
        _audio_peak = max(0.0, min(1.0, _audio_peak))

    if DEBUG_AUDIO:
        # Print a compact line: rms, block_peak, envelope (0..1)
        print(f"DBG_AUDIO rms={rms:.6f} peak={block_peak:.6f} env={_audio_peak:.6f} gain={audio_gain}")

# ------------------------------------------------------------
# Get current audio level
# ------------------------------------------------------------
def get_audio_level():
    with _audio_lock:
        return _audio_level


# ------------------------------------------------------------
# Start audio stream for a given device
# ------------------------------------------------------------
def _start_stream(device_index):
    global _audio_stream, _active_device_index

    # Stop existing stream if running
    if _audio_stream is not None:
        _audio_stream.stop()
        _audio_stream.close()
        _audio_stream = None

    # Start new stream
    _audio_stream = sd.InputStream(
        device=device_index,
        channels=1,
        callback=_audio_callback,
        samplerate=44100,
        blocksize=1024
    )

    _audio_stream.start()
    _active_device_index = device_index
    print(f"Audio engine: started device {device_index}")


# ------------------------------------------------------------
# Public function to switch audio device
# ------------------------------------------------------------
def set_audio_device(device_index):
    print(f"Switching audio device to {device_index}")
    _start_stream(device_index)


# ------------------------------------------------------------
# Start audio engine with default device
# ------------------------------------------------------------
def start_audio_engine(default_device=None):
    devices = list_audio_devices()

    if not devices:
        print("No audio input devices found!")
        return

    # If no default specified, use the first input device
    if default_device is None:
        default_device = devices[0]["index"]

    _start_stream(default_device)