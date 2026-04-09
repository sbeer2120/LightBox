import serial
import time

PORT = "COM10"
BAUD = 115200

def send(cmd):
    print("HOST ->", cmd.strip())
    ser.write((cmd + "\n").encode("ascii"))
    time.sleep(0.2)

# ------------------------------------------------------------
# MAIN
# ------------------------------------------------------------
ser = serial.Serial(PORT, BAUD, timeout=1)
print(f"Opened {PORT} @ {BAUD}")

# Give MCU time to boot and print READY
time.sleep(1.0)
ser.reset_input_buffer()

# Test sequence
tests = [
    ("Red",        "SETALL 255 0 0 255 0 0 255 0 0"),
    ("Green",      "SETALL 0 255 0 0 255 0 0 255 0"),
    ("Blue",       "SETALL 0 0 255 0 0 255 0 0 255"),
    ("Yellow",     "SETALL 255 255 0 255 255 0 255 255 0"),
    ("Cyan",       "SETALL 0 255 255 0 255 255 0 255 255"),
    ("Magenta",    "SETALL 255 0 255 255 0 255 255 0 255"),
    ("White",      "SETALL 255 255 255 255 255 255 255 255 255"),
    ("Dim White",  "SETALL 40 40 40 40 40 40 40 40 40"),
    ("Off",        "SETALL 0 0 0 0 0 0 0 0 0"),
]

for name, cmd in tests:
    print(f"\n=== {name} ===")
    send(cmd)
    time.sleep(1.0)

print("\nDone.")
ser.close()