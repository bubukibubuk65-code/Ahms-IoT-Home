import { LogicConfig } from './types';

function pinLiteral(pin: string): string {
  if (pin.startsWith('D')) return pin.slice(1);
  return pin;
}

export function generateDefaultCppSketch(logic: LogicConfig): string {
  const red = pinLiteral(logic.redPin);
  const yel = pinLiteral(logic.yellowPin);
  const grn = pinLiteral(logic.greenPin);
  const btn = pinLiteral(logic.buttonPin);
  const sen = pinLiteral(logic.sensorPin);
  const act = pinLiteral(logic.actuatorPin);

  switch (logic.mode) {
    case 'traffic-light':
      return `// Specify traffic phase timings in seconds
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int PED_BTN = ${btn};

int greenSeconds = ${logic.greenDurationSec};
int yellowSeconds = ${logic.yellowDurationSec};
int redSeconds = ${logic.redDurationSec};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(PED_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(GREEN_PIN, HIGH);
  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(RED_PIN, LOW);
  Serial.println("GREEN phase active");
  delay(greenSeconds * 1000);

  digitalWrite(GREEN_PIN, LOW);
  digitalWrite(YELLOW_PIN, HIGH);
  Serial.println("YELLOW caution phase");
  delay(yellowSeconds * 1000);

  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(RED_PIN, HIGH);
  if (digitalRead(PED_BTN) == LOW) {
    Serial.println("PEDESTRIAN WALK enabled");
    delay((redSeconds + 3) * 1000);
  } else {
    Serial.println("RED stop phase");
    delay(redSeconds * 1000);
  }
}`;

    case 'smart-crosswalk':
      return `// Crosswalk phases in seconds + audio beacon on D${act}
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int PED_BTN = ${btn};
const int BEACON_PIN = ${act};

int greenSeconds = ${logic.greenDurationSec};
int yellowSeconds = ${logic.yellowDurationSec};
int redSeconds = ${logic.redDurationSec};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BEACON_PIN, OUTPUT);
  pinMode(PED_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(BEACON_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(RED_PIN, LOW);
  delay(greenSeconds * 1000);

  digitalWrite(GREEN_PIN, LOW);
  digitalWrite(YELLOW_PIN, HIGH);
  delay(yellowSeconds * 1000);

  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(RED_PIN, HIGH);
  if (digitalRead(PED_BTN) == LOW) {
    digitalWrite(BEACON_PIN, HIGH);
    Serial.println("Crosswalk WALK + audio beacon ON");
    delay((redSeconds + 3) * 1000);
  } else {
    Serial.println("RED vehicle hold");
    delay(redSeconds * 1000);
  }
  digitalWrite(BEACON_PIN, LOW);
}`;

    case 'smart-parking': {
      const meters = (logic.thresholdValue / 100).toFixed(2);
      return `// Parking bay ultrasonic threshold in meters
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int SENSOR_PIN = ${sen};

float occupiedMeters = ${meters};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float distanceMeters = analogRead(SENSOR_PIN) / 100.0;
  if (distanceMeters > 0 && distanceMeters <= occupiedMeters) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    Serial.println("Bay OCCUPIED (m):", distanceMeters);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    Serial.println("Bay AVAILABLE (m):", distanceMeters);
  }
  delay(200);
}`;
    }

    case 'vehicle-gate': {
      const meters = (logic.thresholdValue / 100).toFixed(2);
      return `// Toll barrier trigger distance in meters + override button
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int GATE_PIN = ${act};
const int BTN_PIN = ${btn};
const int SENSOR_PIN = ${sen};

float approachMeters = ${meters};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(GATE_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  float distanceMeters = analogRead(SENSOR_PIN) / 100.0;
  if ((distanceMeters > 0 && distanceMeters <= approachMeters) || digitalRead(BTN_PIN) == LOW) {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(GATE_PIN, HIGH);
    Serial.println("Gate OPEN - Distance (m):", distanceMeters);
  } else {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(GATE_PIN, LOW);
  }
  delay(200);
}`;
    }

    case 'auto-door':
      return `// Smart entrance PIR threshold (%) + motorized door actuator
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int DOOR_PIN = ${act};
const int BTN_PIN = ${btn};
const int PIR_PIN = ${sen};

int motionThreshold = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(DOOR_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int pirLevel = analogRead(PIR_PIN);
  if (pirLevel >= motionThreshold || digitalRead(BTN_PIN) == LOW) {
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(RED_PIN, LOW);
    digitalWrite(DOOR_PIN, HIGH);
    Serial.println("Person detected - Sliding door OPEN");
  } else {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(DOOR_PIN, LOW);
  }
  delay(200);
}`;

    case 'security-alarm':
      return `// Intrusion detection threshold + flashing strobe & siren
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int SIREN_PIN = ${act};
const int PANIC_BTN = ${btn};
const int PIR_PIN = ${sen};

int zoneThreshold = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(SIREN_PIN, OUTPUT);
  pinMode(PANIC_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int motion = analogRead(PIR_PIN);
  if (motion >= zoneThreshold || digitalRead(PANIC_BTN) == LOW) {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(SIREN_PIN, HIGH);
    digitalWrite(RED_PIN, HIGH);
    Serial.println("INTRUSION ALERT:", motion);
    delay(250);
    digitalWrite(RED_PIN, LOW);
    delay(250);
  } else {
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(RED_PIN, LOW);
    digitalWrite(SIREN_PIN, LOW);
    delay(200);
  }
}`;

    case 'climate-fan':
      return `// Room HVAC temperature setpoint in degrees Celsius
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int FAN_PIN = ${act};
const int TEMP_PIN = ${sen};

int setpointC = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(FAN_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int tempC = analogRead(TEMP_PIN);
  if (tempC >= setpointC + 8) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(FAN_PIN, HIGH);
    Serial.println("High heat (C) - Max cooling:", tempC);
  } else if (tempC >= setpointC) {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(FAN_PIN, HIGH);
    Serial.println("Warm room (C) - Fan ON:", tempC);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(FAN_PIN, LOW);
  }
  delay(250);
}`;

    case 'motion-lighting':
      return `// Corridor occupancy lighting relay + wall switch override
const int GREEN_PIN = ${grn};
const int RELAY_PIN = ${act};
const int SWITCH_BTN = ${btn};
const int PIR_PIN = ${sen};

int occupancyThreshold = ${logic.thresholdValue};

void setup() {
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(SWITCH_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int pir = analogRead(PIR_PIN);
  if (pir >= occupancyThreshold || digitalRead(SWITCH_BTN) == LOW) {
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(RELAY_PIN, HIGH);
    Serial.println("Corridor occupied - Lights ON");
  } else {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(RELAY_PIN, LOW);
  }
  delay(200);
}`;

    case 'adaptive-streetlight':
      return `// Dusk-to-dawn ambient lux threshold (turns ON when <= duskLux)
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int LAMP_RELAY = ${act};
const int LUX_PIN = ${sen};

int duskLux = ${logic.thresholdValue};

void setup() {
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(LAMP_RELAY, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int ambientLux = analogRead(LUX_PIN);
  if (ambientLux <= duskLux) {
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(LAMP_RELAY, HIGH);
    Serial.println("Night mode (lx) - Streetlamp ON:", ambientLux);
  } else {
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(LAMP_RELAY, LOW);
  }
  delay(250);
}`;

    case 'cold-chain':
      return `// Vaccine cold-chain limits (2°C to maxSafeTempC)
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int SIREN_PIN = ${act};

int maxSafeTempC = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(SIREN_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int tempC = analogRead(${sen});
  if (tempC > maxSafeTempC + 2 || tempC < 1) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(SIREN_PIN, HIGH);
    Serial.println("CRITICAL cold-chain alert (C):", tempC);
  } else if (tempC > maxSafeTempC) {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(SIREN_PIN, LOW);
    Serial.println("Temp drift warning (C):", tempC);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(SIREN_PIN, LOW);
  }
  delay(250);
}`;

    case 'patient-call':
      return `// Bedside nurse call button + corridor beacon & chime
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int CHIME_PIN = ${act};
const int CALL_BTN = ${btn};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(CHIME_PIN, OUTPUT);
  pinMode(CALL_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(CALL_BTN) == LOW) {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(CHIME_PIN, HIGH);
    digitalWrite(RED_PIN, HIGH);
    Serial.println("NURSE CALL ACTIVE - Patient needs assistance");
    delay(300);
    digitalWrite(RED_PIN, LOW);
    delay(300);
  } else {
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(RED_PIN, LOW);
    digitalWrite(CHIME_PIN, LOW);
    delay(150);
  }
}`;

    case 'auto-irrigation':
      return `// Soil moisture threshold (%) and check interval (seconds)
const int RED_PIN = ${red};
const int GREEN_PIN = ${grn};
const int PUMP_PIN = ${act};
const int SOIL_PIN = ${sen};

int dryPercent = ${logic.thresholdValue};
int checkSeconds = 1;

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(PUMP_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int moisture = analogRead(SOIL_PIN);
  if (moisture < dryPercent) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(PUMP_PIN, HIGH);
    Serial.println("Soil dry - Drip pump ON (%):", moisture);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(PUMP_PIN, LOW);
  }
  delay(checkSeconds * 500);
}`;

    case 'greenhouse-vent':
      return `// Greenhouse canopy heat limit (°C) -> opens roof louvers & fan
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int VENT_PIN = ${act};
const int TEMP_PIN = ${sen};

int ventOpenTempC = ${logic.thresholdValue};

void setup() {
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(VENT_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int canopyTemp = analogRead(TEMP_PIN);
  if (canopyTemp >= ventOpenTempC) {
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(VENT_PIN, HIGH);
    Serial.println("Greenhouse hot (C) - Vents OPEN:", canopyTemp);
  } else {
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(VENT_PIN, LOW);
  }
  delay(250);
}`;

    case 'machine-monitor':
      return `// Industrial CNC motor load (%) + E-Stop interlock
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int ALARM_PIN = ${act};
const int ESTOP_BTN = ${btn};
const int LOAD_PIN = ${sen};

int overloadPct = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(ALARM_PIN, OUTPUT);
  pinMode(ESTOP_BTN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int loadPct = analogRead(LOAD_PIN);
  if (digitalRead(ESTOP_BTN) == LOW || loadPct >= overloadPct) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(ALARM_PIN, HIGH);
    Serial.println("MACHINE HALTED - Interlock active (%):", loadPct);
  } else if (loadPct >= overloadPct - 15) {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(ALARM_PIN, LOW);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(ALARM_PIN, LOW);
  }
  delay(200);
}`;

    case 'conveyor-sort': {
      const meters = (logic.thresholdValue / 100).toFixed(2);
      return `// Parcel proximity threshold in meters + servo diverter
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int DIVERTER_PIN = ${act};
const int BTN_PIN = ${btn};
const int SENSOR_PIN = ${sen};

float detectMeters = ${meters};

void setup() {
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(DIVERTER_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  float distMeters = analogRead(SENSOR_PIN) / 100.0;
  if ((distMeters > 0 && distMeters <= detectMeters) || digitalRead(BTN_PIN) == LOW) {
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(DIVERTER_PIN, HIGH);
    Serial.println("Parcel detected - Diverter arm ACTIVE");
  } else {
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(DIVERTER_PIN, LOW);
  }
  delay(150);
}`;
    }

    case 'air-quality':
    case 'flood-warning':
    case 'smart-waste-bin': {
      const unitLabel =
        logic.mode === 'air-quality'
          ? 'AQI'
          : logic.mode === 'flood-warning'
            ? 'Canal %'
            : 'Fill %';
      return `// 3-tier environmental threshold (${unitLabel}) + response actuator
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int ACTUATOR_PIN = ${act};
const int SENSOR_PIN = ${sen};

int alertThreshold = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(ACTUATOR_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int level = analogRead(SENSOR_PIN);
  if (level >= alertThreshold) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(ACTUATOR_PIN, HIGH);
    Serial.println("CRITICAL ${unitLabel}:", level);
  } else if (level >= alertThreshold * 0.65) {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(ACTUATOR_PIN, LOW);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(ACTUATOR_PIN, LOW);
  }
  delay(250);
}`;
    }

    default:
      return `// Customize pins, thresholds, and timing in seconds
const int RED_PIN = ${red};
const int YELLOW_PIN = ${yel};
const int GREEN_PIN = ${grn};
const int BTN_PIN = ${btn};
const int ACTUATOR_PIN = ${act};

int threshold = ${logic.thresholdValue};

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(ACTUATOR_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int sensorVal = analogRead(${sen});
  if (sensorVal >= threshold || digitalRead(BTN_PIN) == LOW) {
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(ACTUATOR_PIN, HIGH);
    Serial.println("Threshold triggered:", sensorVal);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(ACTUATOR_PIN, LOW);
  }
  delay(250);
}`;
  }
}
