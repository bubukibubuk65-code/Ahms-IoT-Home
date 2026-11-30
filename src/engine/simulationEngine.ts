import { validateCircuit } from './circuitValidator';
import { CppSyntaxError, CppVmState, stepCppVm } from './cppInterpreter';
import {
  ActuatorResolvedState,
  ButtonResolvedState,
  CircuitComponent,
  LedResolvedState,
  LogicConfig,
  SensorResolvedState,
  SimulationSnapshot,
  SimulationStatus,
  TrafficPhaseInfo,
  Wire,
} from './types';

export interface EngineRuntimeInput {
  components: CircuitComponent[];
  wires: Wire[];
  logic: LogicConfig;
  pressedButtons: Set<string>;
  elapsedSec: number;
  pedestrianQueued: boolean;
  running: boolean;
  cppVm?: CppVmState | null;
  cppError?: CppSyntaxError | null;
}

export function stepCppRuntime(
  vm: CppVmState,
  dtMs: number,
  components: CircuitComponent[],
  wires: Wire[],
  logic: LogicConfig,
  pressedButtons: Set<string>
): void {
  const validation = validateCircuit(components, wires, logic, pressedButtons);
  stepCppVm(vm, dtMs, {
    readDigitalPin: (pinId, pullup) => {
      for (const comp of components) {
        if (comp.type !== 'push-button') continue;
        const path = validation.buttonPaths[comp.id];
        if (path && path.connectedPin === pinId && path.hasReturnPath) {
          const pressed = pressedButtons.has(comp.id);
          return pullup ? !pressed : pressed;
        }
      }
      return pullup;
    },
    readAnalogPin: (pinId) => {
      for (const comp of components) {
        if (comp.type !== 'sensor-module') continue;
        const path = validation.sensorPaths[comp.id];
        if (path && path.powered && path.signalPin === pinId) {
          return comp.props.sensorValue ?? 0;
        }
      }
      return 0;
    },
  });
}

function getAllArduinoPins(logic: LogicConfig): Record<string, 'OUTPUT' | 'INPUT' | 'POWER' | 'GND'> {
  const modes: Record<string, 'OUTPUT' | 'INPUT' | 'POWER' | 'GND'> = {
    '5V': 'POWER',
    GND: 'GND',
    GND2: 'GND',
    GND_TOP: 'GND',
    D13: 'OUTPUT',
    D12: 'OUTPUT',
    D11: 'OUTPUT',
    D10: 'OUTPUT',
    D9: 'OUTPUT',
    D8: 'OUTPUT',
    D7: 'OUTPUT',
    D6: 'OUTPUT',
    D5: 'OUTPUT',
    D4: 'OUTPUT',
    D3: 'OUTPUT',
    D2: 'INPUT',
    A0: 'INPUT',
    A1: 'INPUT',
    A2: 'INPUT',
  };
  modes[logic.redPin] = 'OUTPUT';
  modes[logic.yellowPin] = 'OUTPUT';
  modes[logic.greenPin] = 'OUTPUT';
  modes[logic.actuatorPin] = 'OUTPUT';
  modes[logic.buttonPin] = 'INPUT';
  modes[logic.sensorPin] = 'INPUT';
  return modes;
}

export function stepSimulation(input: EngineRuntimeInput): {
  snapshot: SimulationSnapshot;
  nextPedestrianQueued: boolean;
} {
  const { components, wires, logic, pressedButtons, elapsedSec, running, cppVm, cppError } = input;
  let nextPedestrianQueued = input.pedestrianQueued;

  const validation = validateCircuit(components, wires, logic, pressedButtons);
  const pinModes = getAllArduinoPins(logic);
  const pinStates: Record<string, boolean> = { '5V': true };

  // Compute wired button input states
  const buttonStates: Record<string, ButtonResolvedState> = {};
  let activeButtonSignalOnButtonPin = false;

  for (const comp of components) {
    if (comp.type !== 'push-button') continue;
    const path = validation.buttonPaths[comp.id];
    const pressed = pressedButtons.has(comp.id);
    const connectedPin = path?.connectedPin ?? null;
    const wired = Boolean(connectedPin && path?.hasReturnPath);
    if (pressed && wired && connectedPin === logic.buttonPin) {
      activeButtonSignalOnButtonPin = true;
    }
    buttonStates[comp.id] = {
      componentId: comp.id,
      label: comp.props.label || 'Push Button',
      pressed,
      connectedPin,
      wiredToGroundOrPower: path?.hasReturnPath ?? false,
    };
  }

  // Compute wired sensor readings
  const sensorStates: Record<string, SensorResolvedState> = {};
  let primarySensorReading: number | null = null;

  for (const comp of components) {
    if (comp.type !== 'sensor-module') continue;
    const path = validation.sensorPaths[comp.id];
    const powered = path?.powered ?? false;
    const connectedPin = path?.signalPin ?? null;
    const rawValue = comp.props.sensorValue ?? 50;
    const effectiveValue = powered && connectedPin ? rawValue : 0;

    if (powered && connectedPin === logic.sensorPin) {
      primarySensorReading = effectiveValue;
    }

    sensorStates[comp.id] = {
      componentId: comp.id,
      kind: comp.props.sensorKind ?? 'motion-pir',
      label: comp.props.label || 'Sensor',
      value: effectiveValue,
      connectedPin,
      powered,
      issue: !powered
        ? 'Sensor unpowered (check VCC/GND)'
        : !connectedPin
          ? 'SIG pin not wired to Arduino'
          : undefined,
    };
  }

  // Determine simulation status
  const activeCppError = logic.useCpp ? cppError ?? null : null;
  if (activeCppError) {
    validation.issues.unshift({
      id: `cpp-syntax-${activeCppError.line}`,
      severity: 'error',
      title: `C++ Sketch Error (Line ${activeCppError.line})`,
      detail: activeCppError.message,
    });
  }

  let status: SimulationStatus = 'stopped';
  if (running) {
    status =
      validation.hasShortCircuit || !validation.valid || Boolean(activeCppError)
        ? 'error'
        : 'running';
  }

  let trafficInfo: TrafficPhaseInfo = {
    phase: 'red',
    remainingSec: logic.redDurationSec,
    pedestrianQueued: nextPedestrianQueued,
    pedestrianWalk: false,
  };

  let realWorldSummary = 'Simulation stopped. Press Run to execute circuit logic.';
  let statusHeadline = 'Ready';

  // Execute microcontroller program only if running, Arduino present, and no critical short circuit
  const canExecuteLogic =
    running && validation.hasArduino && !validation.hasShortCircuit && !activeCppError;

  if (running && activeCppError) {
    statusHeadline = `C++ Compile Error (Line ${activeCppError.line})`;
    realWorldSummary = `${activeCppError.message} — Fix your Arduino C++ sketch to run.`;
  } else if (running && validation.hasShortCircuit) {
    statusHeadline = 'Short Circuit Protection Tripped';
    realWorldSummary =
      'Power supply halted due to a direct short circuit to GND. Fix the highlighted wiring error.';
  } else if (running && !validation.hasArduino) {
    statusHeadline = 'Static 5V Supply Active (No Arduino)';
    realWorldSummary =
      'Circuit is powered by static 5V DC only without programmable Arduino pin control.';
  } else if (canExecuteLogic && logic.useCpp && cppVm) {
    Object.assign(pinStates, cppVm.pinStates);
    Object.assign(pinModes, cppVm.pinModes);
    if (activeButtonSignalOnButtonPin && logic.pedestrianEnabled) {
      nextPedestrianQueued = true;
    }
    const rOn = Boolean(pinStates[logic.redPin]);
    const yOn = Boolean(pinStates[logic.yellowPin]);
    const gOn = Boolean(pinStates[logic.greenPin]);
    const waitRemSec = Math.ceil(cppVm.waitRemainingMs / 1000);
    trafficInfo = {
      phase: rOn ? 'red' : yOn ? 'yellow' : 'green',
      remainingSec: waitRemSec,
      pedestrianQueued: nextPedestrianQueued,
      pedestrianWalk: rOn && logic.pedestrianEnabled && nextPedestrianQueued,
    };
    if (rOn && nextPedestrianQueued && waitRemSec <= 1) {
      nextPedestrianQueued = false;
    }
    statusHeadline = `C++ Sketch Running${waitRemSec > 0 ? ` (${waitRemSec}s)` : ''}`;
    realWorldSummary = `Arduino C++ sketch driving pins (${Object.entries(pinStates)
      .filter(([k, v]) => k !== '5V' && v)
      .map(([k]) => k)
      .join(', ') || 'all LOW'}).`;
  } else if (canExecuteLogic) {
    // Latch pedestrian request if button wired to buttonPin is pressed
    if (activeButtonSignalOnButtonPin && logic.pedestrianEnabled) {
      nextPedestrianQueued = true;
    }

    const rDur = Math.max(1, logic.redDurationSec);
    const yDur = Math.max(1, logic.yellowDurationSec);
    const gDur = Math.max(1, logic.greenDurationSec);
    const cycleTotal = rDur + gDur + yDur;
    const tMod = elapsedSec % cycleTotal;

    const sensorVal = primarySensorReading ?? 0;
    const threshold = logic.thresholdValue;

    switch (logic.mode) {
      case 'traffic-light':
      case 'smart-crosswalk': {
        // Sequence: Green -> Yellow -> Red (with Pedestrian Walk during Red if queued)
        if (tMod < gDur) {
          pinStates[logic.greenPin] = true;
          pinStates[logic.yellowPin] = false;
          pinStates[logic.redPin] = false;
          const rem = Math.ceil(gDur - tMod);
          // If pedestrian pressed during green, speed transition when < 1s or indicate queued
          trafficInfo = {
            phase: 'green',
            remainingSec: rem,
            pedestrianQueued: nextPedestrianQueued,
            pedestrianWalk: false,
          };
          statusHeadline = `Phase: GREEN (${rem}s)`;
          realWorldSummary = nextPedestrianQueued
            ? 'Traffic flowing on Green · Pedestrian crossing requested for next Red phase.'
            : 'Traffic flowing on Green signal.';
        } else if (tMod < gDur + yDur) {
          pinStates[logic.greenPin] = false;
          pinStates[logic.yellowPin] = true;
          pinStates[logic.redPin] = false;
          const rem = Math.ceil(gDur + yDur - tMod);
          trafficInfo = {
            phase: 'yellow',
            remainingSec: rem,
            pedestrianQueued: nextPedestrianQueued,
            pedestrianWalk: false,
          };
          statusHeadline = `Phase: YELLOW (${rem}s)`;
          realWorldSummary = 'Caution phase active — vehicles preparing to stop.';
        } else {
          pinStates[logic.greenPin] = false;
          pinStates[logic.yellowPin] = false;
          pinStates[logic.redPin] = true;
          const rem = Math.ceil(cycleTotal - tMod);
          const walk = logic.pedestrianEnabled && nextPedestrianQueued;
          if (rem <= 1 && nextPedestrianQueued) {
            // Clear queue right as red finishes
            nextPedestrianQueued = false;
          }
          trafficInfo = {
            phase: 'red',
            remainingSec: rem,
            pedestrianQueued: nextPedestrianQueued,
            pedestrianWalk: walk,
          };
          if (logic.mode === 'smart-crosswalk') {
            pinStates[logic.actuatorPin] = walk;
          }
          statusHeadline = walk ? `Phase: RED + WALK (${rem}s)` : `Phase: RED (${rem}s)`;
          realWorldSummary = walk
            ? 'Red signal active — Pedestrian WALK beacon enabled.'
            : 'Red signal active — Cross traffic halted.';
        }
        break;
      }

      case 'smart-parking': {
        // Ultrasonic distance < threshold => Bay Occupied (Red ON, Green OFF)
        const occupied = primarySensorReading !== null && sensorVal <= threshold;
        pinStates[logic.redPin] = occupied;
        pinStates[logic.greenPin] = !occupied;
        statusHeadline =
          primarySensorReading === null
            ? 'Sensor Unconnected'
            : occupied
              ? `Bay Occupied (${sensorVal} cm)`
              : `Bay Available (${sensorVal} cm)`;
        realWorldSummary =
          primarySensorReading === null
            ? 'Ultrasonic bay sensor is offline — check sensor wiring.'
            : occupied
              ? `Vehicle detected at ${sensorVal} cm — Overhead bay indicator is RED.`
              : `Bay clear (${sensorVal} cm) — Overhead bay indicator is GREEN.`;
        break;
      }

      case 'vehicle-gate': {
        // Vehicle close (<= threshold) or button override opens gate (Green + Servo HIGH)
        const detected =
          (primarySensorReading !== null && sensorVal <= threshold) ||
          activeButtonSignalOnButtonPin;
        pinStates[logic.greenPin] = detected;
        pinStates[logic.redPin] = !detected;
        pinStates[logic.actuatorPin] = detected;
        statusHeadline = detected ? 'Gate Open · Vehicle Authorized' : 'Gate Closed · Waiting';
        realWorldSummary = detected
          ? 'Approach sensor triggered — Barrier arm raised and Green clearance lit.'
          : 'No vehicle in entry zone — Barrier arm lowered and Red stop light active.';
        break;
      }

      case 'auto-door': {
        const motionDetected =
          (primarySensorReading !== null && sensorVal >= threshold) ||
          activeButtonSignalOnButtonPin;
        pinStates[logic.greenPin] = motionDetected;
        pinStates[logic.redPin] = !motionDetected;
        pinStates[logic.actuatorPin] = motionDetected;
        statusHeadline = motionDetected ? 'Motion Detected · Door Open' : 'Idle · Door Locked';
        realWorldSummary = motionDetected
          ? 'PIR sensor detected entry motion — Sliding door actuator energized.'
          : 'Entrance clear — Door closed and standby LED lit.';
        break;
      }

      case 'security-alarm': {
        const triggered =
          (primarySensorReading !== null && sensorVal >= threshold) ||
          activeButtonSignalOnButtonPin;
        const blink = Math.floor(elapsedSec * 4) % 2 === 0;
        pinStates[logic.redPin] = triggered && blink;
        pinStates[logic.greenPin] = !triggered;
        pinStates[logic.actuatorPin] = triggered;
        statusHeadline = triggered ? 'INTRUSION ALERT ACTIVE' : 'Perimeter Armed · Nominal';
        realWorldSummary = triggered
          ? 'Security zone breached — Strobe Red LED and siren buzzer activated.'
          : 'All zones secure — Armed Green status indicator steady.';
        break;
      }

      case 'climate-fan': {
        const warm = primarySensorReading !== null && sensorVal >= threshold;
        const hot = primarySensorReading !== null && sensorVal >= threshold + 8;
        pinStates[logic.actuatorPin] = warm;
        pinStates[logic.redPin] = hot;
        pinStates[logic.yellowPin] = warm && !hot;
        pinStates[logic.greenPin] = !warm;
        statusHeadline = hot
          ? `Over-Temp (${sensorVal}°C) · Max Cooling`
          : warm
            ? `Cooling Active (${sensorVal}°C)`
            : `Optimal Temp (${sensorVal}°C)`;
        realWorldSummary = warm
          ? `Indoor temp ${sensorVal}°C exceeds ${threshold}°C setpoint — HVAC cooling fan running.`
          : `Indoor temp ${sensorVal}°C within comfort target — Fan idle.`;
        break;
      }

      case 'motion-lighting': {
        const active =
          (primarySensorReading !== null && sensorVal >= threshold) ||
          activeButtonSignalOnButtonPin;
        pinStates[logic.greenPin] = active;
        pinStates[logic.actuatorPin] = active;
        statusHeadline = active ? 'Occupancy Detected · Lights ON' : 'Vacant · Energy Saver';
        realWorldSummary = active
          ? 'Corridor motion detected — Relay switched overhead fixtures ON.'
          : 'No occupancy detected — Corridor lighting powered down.';
        break;
      }

      case 'adaptive-streetlight': {
        const darkOutside = primarySensorReading !== null && sensorVal <= threshold;
        pinStates[logic.yellowPin] = darkOutside;
        pinStates[logic.greenPin] = !darkOutside;
        pinStates[logic.actuatorPin] = darkOutside;
        statusHeadline = darkOutside
          ? `Night Mode (${sensorVal} lx) · Streetlight ON`
          : `Daylight (${sensorVal} lx) · Standby`;
        realWorldSummary = darkOutside
          ? `Ambient light dropped to ${sensorVal} lx — Streetlight relay energized.`
          : `Daylight sufficient (${sensorVal} lx) — Streetlight remains off.`;
        break;
      }

      case 'cold-chain': {
        // Vaccine storage safe window: 2°C to threshold (default 8°C)
        const temp = primarySensorReading ?? 5;
        const critical = primarySensorReading !== null && (temp > threshold + 2 || temp < 1);
        const warning = primarySensorReading !== null && !critical && temp > threshold;
        pinStates[logic.redPin] = critical;
        pinStates[logic.yellowPin] = warning;
        pinStates[logic.greenPin] = !critical && !warning && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = critical;
        statusHeadline = critical
          ? `COLD-CHAIN BREACH (${temp}°C)`
          : warning
            ? `Temp Drift Warning (${temp}°C)`
            : `Cold Storage Safe (${temp}°C)`;
        realWorldSummary = critical
          ? `Vaccine fridge at ${temp}°C outside safe 2–${threshold}°C band — Alarm buzzer active.`
          : warning
            ? `Storage rising to ${temp}°C — Pre-alert amber indicator lit.`
            : `Storage stable at ${temp}°C — Vaccines within compliant range.`;
        break;
      }

      case 'patient-call': {
        const callActive = activeButtonSignalOnButtonPin;
        const pulse = Math.floor(elapsedSec * 2) % 2 === 0;
        pinStates[logic.redPin] = callActive && pulse;
        pinStates[logic.greenPin] = !callActive;
        pinStates[logic.actuatorPin] = callActive;
        statusHeadline = callActive ? 'NURSE CALL ACTIVE' : 'Station Standby · Ready';
        realWorldSummary = callActive
          ? 'Bedside call button pressed — Nurse station beacon & chime active.'
          : 'No active patient call — Monitoring standby.';
        break;
      }

      case 'auto-irrigation': {
        // Soil moisture < threshold => dry => pump ON
        const dry = primarySensorReading !== null && sensorVal < threshold;
        pinStates[logic.redPin] = dry;
        pinStates[logic.greenPin] = !dry && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = dry;
        statusHeadline = dry
          ? `Soil Dry (${sensorVal}%) · Pump Running`
          : `Soil Hydrated (${sensorVal}%)`;
        realWorldSummary = dry
          ? `Soil moisture ${sensorVal}% below ${threshold}% target — Drip irrigation pump active.`
          : `Soil moisture healthy at ${sensorVal}% — Irrigation valve closed.`;
        break;
      }

      case 'greenhouse-vent': {
        const hot = primarySensorReading !== null && sensorVal >= threshold;
        pinStates[logic.yellowPin] = hot;
        pinStates[logic.greenPin] = !hot && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = hot;
        statusHeadline = hot
          ? `Greenhouse Hot (${sensorVal}°C) · Vents Open`
          : `Climate Balanced (${sensorVal}°C)`;
        realWorldSummary = hot
          ? `Canopy temperature ${sensorVal}°C triggered roof louver & exhaust actuator.`
          : `Greenhouse at ${sensorVal}°C — Vents sealed to retain warmth.`;
        break;
      }

      case 'machine-monitor': {
        const eStop = activeButtonSignalOnButtonPin;
        const overload = primarySensorReading !== null && sensorVal >= threshold;
        const caution = primarySensorReading !== null && !overload && sensorVal >= threshold - 15;
        pinStates[logic.redPin] = eStop || overload;
        pinStates[logic.yellowPin] = !eStop && !overload && caution;
        pinStates[logic.greenPin] = !eStop && !overload && !caution;
        pinStates[logic.actuatorPin] = eStop || overload;
        statusHeadline = eStop
          ? 'E-STOP ENGAGED'
          : overload
            ? `OVERLOAD FAULT (${sensorVal}%)`
            : caution
              ? `High Load (${sensorVal}%)`
              : `Machine Running (${sensorVal}%)`;
        realWorldSummary =
          eStop || overload
            ? 'Machine halted — Red stack light and shutdown interlock engaged.'
            : caution
              ? 'Elevated vibration/load — Yellow caution beacon active.'
              : 'Spindle & motor operating within nominal envelope.';
        break;
      }

      case 'conveyor-sort': {
        const objectDetected =
          (primarySensorReading !== null && sensorVal <= threshold) ||
          activeButtonSignalOnButtonPin;
        pinStates[logic.yellowPin] = objectDetected;
        pinStates[logic.greenPin] = !objectDetected;
        pinStates[logic.actuatorPin] = objectDetected;
        statusHeadline = objectDetected ? 'Item Detected · Diverter Active' : 'Conveyor Clear';
        realWorldSummary = objectDetected
          ? 'Sensor triggered — Pneumatic servo diverter routing package to Lane B.'
          : 'Conveyor belt running — Monitoring next item.';
        break;
      }

      case 'air-quality': {
        const aqi = primarySensorReading ?? 40;
        const hazardous = primarySensorReading !== null && aqi >= threshold;
        const moderate = primarySensorReading !== null && !hazardous && aqi >= threshold * 0.6;
        pinStates[logic.redPin] = hazardous;
        pinStates[logic.yellowPin] = moderate;
        pinStates[logic.greenPin] = !hazardous && !moderate && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = hazardous;
        statusHeadline = hazardous
          ? `Poor Air (${aqi} AQI) · Filtration Max`
          : moderate
            ? `Moderate Air (${aqi} AQI)`
            : `Clean Air (${aqi} AQI)`;
        realWorldSummary = hazardous
          ? `Air quality degraded to ${aqi} AQI — Red alert beacon & exhaust scrubber ON.`
          : moderate
            ? `Moderate particulates (${aqi} AQI) — Amber advisory lit.`
            : `Air quality healthy (${aqi} AQI) — Green nominal beacon lit.`;
        break;
      }

      case 'flood-warning': {
        const level = primarySensorReading ?? 20;
        const critical = primarySensorReading !== null && level >= threshold;
        const rising = primarySensorReading !== null && !critical && level >= threshold * 0.65;
        pinStates[logic.redPin] = critical;
        pinStates[logic.yellowPin] = rising;
        pinStates[logic.greenPin] = !critical && !rising && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = critical;
        statusHeadline = critical
          ? `FLOOD ALERT (${level}%)`
          : rising
            ? `Water Rising (${level}%)`
            : `Water Level Safe (${level}%)`;
        realWorldSummary = critical
          ? `Canal level at ${level}% — Flood siren & drainage pump engaged.`
          : rising
            ? `Water level elevated (${level}%) — Amber watch active.`
            : `Water level normal (${level}%) — Monitoring steady.`;
        break;
      }

      case 'smart-waste-bin': {
        const fill = primarySensorReading ?? 30;
        const full = primarySensorReading !== null && fill >= threshold;
        const mid = primarySensorReading !== null && !full && fill >= threshold * 0.6;
        pinStates[logic.redPin] = full;
        pinStates[logic.yellowPin] = mid;
        pinStates[logic.greenPin] = !full && !mid && primarySensorReading !== null;
        pinStates[logic.actuatorPin] = full;
        statusHeadline = full
          ? `Bin Full (${fill}%) · Dispatch Needed`
          : mid
            ? `Bin Filling (${fill}%)`
            : `Bin Available (${fill}%)`;
        realWorldSummary = full
          ? `Container at ${fill}% capacity — Red full beacon & collection alert active.`
          : mid
            ? `Container at ${fill}% capacity — Amber indicator lit.`
            : `Container has capacity (${fill}% used) — Green ready indicator lit.`;
        break;
      }
    }
  }

  // Resolve exact electrical LED states from validated circuit + active pinStates
  const ledStates: Record<string, LedResolvedState> = {};
  for (const comp of components) {
    if (comp.type !== 'led') continue;
    const color = comp.props.ledColor ?? 'red';
    const label = comp.props.label || `${color.toUpperCase()} LED`;
    const path = validation.ledPaths[comp.id];

    if (!path) {
      ledStates[comp.id] = {
        componentId: comp.id,
        color,
        label,
        status: 'unconnected',
        brightness: 0,
        drivenByPin: null,
        hasResistor: false,
        resistorOhms: null,
        issue: 'Not wired',
      };
      continue;
    }

    if (path.reversed) {
      ledStates[comp.id] = {
        componentId: comp.id,
        color,
        label,
        status: 'reversed',
        brightness: 0,
        drivenByPin: path.sourcePin,
        hasResistor: path.hasResistor,
        resistorOhms: path.resistorOhms,
        issue: 'Polarity reversed (Anode/Cathode swapped)',
      };
      continue;
    }

    if (!path.wired || !path.sourcePin) {
      ledStates[comp.id] = {
        componentId: comp.id,
        color,
        label,
        status: 'unconnected',
        brightness: 0,
        drivenByPin: path.sourcePin,
        hasResistor: path.hasResistor,
        resistorOhms: path.resistorOhms,
        issue: 'Open circuit — check pin or GND wire',
      };
      continue;
    }

    const isDrivenHigh =
      running &&
      !validation.hasShortCircuit &&
      (path.sourcePin === '5V' || Boolean(pinStates[path.sourcePin]));

    if (!isDrivenHigh) {
      ledStates[comp.id] = {
        componentId: comp.id,
        color,
        label,
        status: 'off',
        brightness: 0,
        drivenByPin: path.sourcePin,
        hasResistor: path.hasResistor,
        resistorOhms: path.resistorOhms,
      };
      continue;
    }

    if (!path.hasResistor) {
      ledStates[comp.id] = {
        componentId: comp.id,
        color,
        label,
        status: 'overcurrent',
        brightness: 0,
        drivenByPin: path.sourcePin,
        hasResistor: false,
        resistorOhms: path.resistorOhms,
        issue: 'Overcurrent! Missing series resistor',
      };
      continue;
    }

    const ohms = path.resistorOhms ?? 220;
    const isDim = ohms > 3300;
    ledStates[comp.id] = {
      componentId: comp.id,
      color,
      label,
      status: isDim ? 'dim' : 'on',
      brightness: isDim ? 0.35 : 1,
      drivenByPin: path.sourcePin,
      hasResistor: true,
      resistorOhms: ohms,
    };
  }

  // Resolve exact electrical Actuator states
  const actuatorStates: Record<string, ActuatorResolvedState> = {};
  for (const comp of components) {
    if (comp.type !== 'actuator-module') continue;
    const kind = comp.props.actuatorKind ?? 'servo-gate';
    const label = comp.props.label || 'Actuator';
    const path = validation.actuatorPaths[comp.id];
    const wired = path?.wiredCorrectly ?? false;
    const drivePin = path?.drivePin ?? null;
    const isHigh =
      running &&
      !validation.hasShortCircuit &&
      wired &&
      drivePin !== null &&
      (drivePin === '5V' || Boolean(pinStates[drivePin]));

    actuatorStates[comp.id] = {
      componentId: comp.id,
      kind,
      label,
      active: isHigh,
      powerLevel: isHigh ? 1 : 0,
      drivenByPin: drivePin,
      wiredCorrectly: wired,
      issue: !wired ? 'Check actuator IN and GND wiring' : undefined,
    };
  }

  // If circuit has LED errors while running in Traffic Light, reflect it honestly in summary
  if (running && !validation.valid) {
    const firstErr = validation.issues.find((i) => i.severity === 'error');
    if (firstErr) {
      statusHeadline = firstErr.title;
      realWorldSummary = `${firstErr.title}: ${firstErr.detail}`;
    }
  }

  return {
    snapshot: {
      status,
      elapsedSec,
      pinStates,
      pinModes,
      ledStates,
      actuatorStates,
      sensorStates,
      buttonStates,
      diagnostics: validation.issues,
      trafficInfo,
      realWorldSummary,
      statusHeadline,
      serialLogs: logic.useCpp && cppVm ? [...cppVm.serialLogs] : [],
      cppError: activeCppError,
    },
    nextPedestrianQueued,
  };
}
