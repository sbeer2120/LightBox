// sketch.ino — 3-LED SETALL parser, robust line buffering, 115200 baud

// ---------------------- PIN MAP ----------------------
// Color mapping (RGB):
// LED 1: 4,3,2
// LED 2: 8,7,6
// LED 3: 13,12,11

const int R1_PIN = 4;
const int G1_PIN = 3;
const int B1_PIN = 2;

const int R2_PIN = 8;
const int G2_PIN = 7;
const int B2_PIN = 6;

const int R3_PIN = 13;
const int G3_PIN = 12;
const int B3_PIN = 11;

// Set true if common-anode
const bool INVERT_PWM = false;

// ---------------------- SERIAL LINE BUFFER ----------------------
static const int LINE_BUF_SIZE = 64;
char lineBuf[LINE_BUF_SIZE];
int linePos = 0;

// ---------------------- FORWARD DECLARATIONS ----------------------
void writeRGBAll(int r1, int g1, int b1,
                 int r2 = -1, int g2 = -1, int b2 = -1,
                 int r3 = -1, int g3 = -1, int b3 = -1);

void processLine(char *line);

// ---------------------- SETUP ----------------------
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("MCU: READY");

  pinMode(R1_PIN, OUTPUT);
  pinMode(G1_PIN, OUTPUT);
  pinMode(B1_PIN, OUTPUT);

  pinMode(R2_PIN, OUTPUT);
  pinMode(G2_PIN, OUTPUT);
  pinMode(B2_PIN, OUTPUT);

  pinMode(R3_PIN, OUTPUT);
  pinMode(G3_PIN, OUTPUT);
  pinMode(B3_PIN, OUTPUT);

  writeRGBAll(0, 0, 0);
}

// ---------------------- MAIN LOOP ----------------------
void loop() {
  while (Serial.available() > 0) {
    char c = Serial.read();

    if (c == '\n' || c == '\r') {
      if (linePos > 0) {
        lineBuf[linePos] = '\0';
        processLine(lineBuf);
        linePos = 0;
      }
    } else {
      if (linePos < LINE_BUF_SIZE - 1) {
        lineBuf[linePos++] = c;
      } else {
        linePos = 0;
      }
    }
  }
}

// ---------------------- LINE PROCESSOR ----------------------
void processLine(char *line) {
  while (*line == ' ' || *line == '\t') {
    line++;
  }

  if (strncmp(line, "SETALL", 6) != 0) {
    return;
  }

  char *p = line + 6;
  while (*p == ' ' || *p == '\t') {
    p++;
  }

  int vals[9];
  int count = 0;

  char *tok = strtok(p, " \t");
  while (tok != NULL && count < 9) {
    vals[count++] = atoi(tok);
    tok = strtok(NULL, " \t");
  }

  if (count == 9) {
    int r1 = vals[0], g1 = vals[1], b1 = vals[2];
    int r2 = vals[3], g2 = vals[4], b2 = vals[5];
    int r3 = vals[6], g3 = vals[7], b3 = vals[8];

    writeRGBAll(r1, g1, b1, r2, g2, b2, r3, g3, b3);
  }
}

// ---------------------- LED WRITE ----------------------
void writeRGBAll(int r1, int g1, int b1,
                 int r2, int g2, int b2,
                 int r3, int g3, int b3) {
  if (r2 < 0) { r2 = r1; g2 = g1; b2 = b1; }
  if (r3 < 0) { r3 = r1; g3 = g1; b3 = b1; }

  r1 = constrain(r1, 0, 255);
  g1 = constrain(g1, 0, 255);
  b1 = constrain(b1, 0, 255);
  r2 = constrain(r2, 0, 255);
  g2 = constrain(g2, 0, 255);
  b2 = constrain(b2, 0, 255);
  r3 = constrain(r3, 0, 255);
  g3 = constrain(g3, 0, 255);
  b3 = constrain(b3, 0, 255);

  if (INVERT_PWM) {
    r1 = 255 - r1; g1 = 255 - g1; b1 = 255 - b1;
    r2 = 255 - r2; g2 = 255 - g2; b2 = 255 - b2;
    r3 = 255 - r3; g3 = 255 - g3; b3 = 255 - b3;
  }

  analogWrite(R1_PIN, r1);
  analogWrite(G1_PIN, g1);
  analogWrite(B1_PIN, b1);

  analogWrite(R2_PIN, r2);
  analogWrite(G2_PIN, g2);
  analogWrite(B2_PIN, b2);

  analogWrite(R3_PIN, r3);
  analogWrite(G3_PIN, g3);
  analogWrite(B3_PIN, b3);
}