#include <Arduino.h>

const int NUM_LEDS = 3;

// Color mapping (RGB):
// LED 3: 13,12,11s
// LED 1: 4,3,2
// LED 2: 8,7,6
// LED 3: 13,12,11
struct LedPins {
  int r, g, b;
};

LedPins leds[NUM_LEDS] = {
  {13, 12, 11},      // LED 0
  {8, 7, 6},         // LED 1
  {4, 3, 2}          // LED 2
};

void hsvToRgb(float h, float s, float v, int &r, int &g, int &b) {
  float c = v * s;
  float x = c * (1 - fabs(fmod(h / 60.0, 2) - 1));
  float m = v - c;

  float r1, g1, b1;
  if (h < 60)      { r1 = c; g1 = x; b1 = 0; }
  else if (h < 120){ r1 = x; g1 = c; b1 = 0; }
  else if (h < 180){ r1 = 0; g1 = c; b1 = x; }
  else if (h < 240){ r1 = 0; g1 = x; b1 = c; }
  else if (h < 300){ r1 = x; g1 = 0; b1 = c; }
  else             { r1 = c; g1 = 0; b1 = x; }

  r = (int)((r1 + m) * 255);
  g = (int)((g1 + m) * 255);
  b = (int)((b1 + m) * 255);
}

void applyLed(int idx, float hueDeg, float brightnessRaw) {
  if (idx < 0 || idx >= NUM_LEDS) return;

  float h = fmod(hueDeg, 360.0);
  if (h < 0) h += 360.0;

  // 1. Full-brightness HSV → RGB
  int r, g, b;
  hsvToRgb(h, 1.0, 1.0, r, g, b);

  // 2. Interpret brightnessRaw as 0–255 and clamp
  uint16_t scale = (uint16_t)brightnessRaw;
  if (scale > 255) scale = 255;

  // 3. Safe 16-bit scaling
  r = (r * scale) / 255;
  g = (g * scale) / 255;
  b = (b * scale) / 255;

  // 4. Output
  analogWrite(leds[idx].r, r);
  analogWrite(leds[idx].g, g);
  analogWrite(leds[idx].b, b);
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < NUM_LEDS; i++) {
    pinMode(leds[i].r, OUTPUT);
    pinMode(leds[i].g, OUTPUT);
    pinMode(leds[i].b, OUTPUT);
  }
}

void loop() {
  if (Serial.available()) {
    char cmd = Serial.read();
    if (cmd == 'L') {
      int idx = Serial.parseInt();
      int hue = Serial.parseInt();
      int bri = Serial.parseInt();
      applyLed(idx, (float)hue, (float)bri);
    }
  }
}