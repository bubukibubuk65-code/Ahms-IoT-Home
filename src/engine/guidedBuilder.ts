import { getComponentTerminals } from './componentCatalog';
import {
  CircuitComponent,
  CircuitProject,
  LedColor,
  LogicConfig,
  ValidationResult,
  Wire,
} from './types';

export interface GuideStepStatus {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  wiringRecipe: string[];
  completed: boolean;
}

export interface GuidedProgress {
  steps: GuideStepStatus[];
  completedCount: number;
  totalCount: number;
  currentStepIndex: number;
  allHardwareReady: boolean;
}

function hasRailConnection(
  components: CircuitComponent[],
  wires: Wire[],
  arduinoRole: 'gnd' | 'power-5v',
  breadboardRailPrefix: 'tn_' | 'bn_' | 'tp_' | 'bp_'
): boolean {
  const unoIds = new Set(components.filter((c) => c.type === 'arduino-uno').map((c) => c.id));
  const bbIds = new Set(components.filter((c) => c.type === 'breadboard').map((c) => c.id));
  if (unoIds.size === 0 || bbIds.size === 0) return false;

  const unoTerms = new Set(
    getComponentTerminals('arduino-uno')
      .filter((t) => t.role === arduinoRole)
      .map((t) => t.id)
  );

  return wires.some((w) => {
    const aIsUno = unoIds.has(w.fromComponentId) && unoTerms.has(w.fromTerminalId);
    const bIsBb = bbIds.has(w.toComponentId) && w.toTerminalId.startsWith(breadboardRailPrefix);
    const bIsUno = unoIds.has(w.toComponentId) && unoTerms.has(w.toTerminalId);
    const aIsBb = bbIds.has(w.fromComponentId) && w.fromTerminalId.startsWith(breadboardRailPrefix);
    return (aIsUno && bIsBb) || (bIsUno && aIsBb);
  });
}

function getPinForLedColor(color: LedColor, logic: LogicConfig): string {
  if (color === 'red') return logic.redPin;
  if (color === 'yellow') return logic.yellowPin;
  return logic.greenPin;
}

export function evaluateGuidedProgress(
  template: CircuitProject,
  components: CircuitComponent[],
  wires: Wire[],
  logic: LogicConfig,
  validation: ValidationResult,
  isRunning: boolean
): GuidedProgress {
  const steps: GuideStepStatus[] = [];

  const hasArduino = components.some((c) => c.type === 'arduino-uno');
  const hasBreadboard = components.some((c) => c.type === 'breadboard');

  // Step 1: Core microcontroller & breadboard
  steps.push({
    id: 'guide-core-hardware',
    stepNumber: steps.length + 1,
    title: 'Place Arduino Uno & Breadboard',
    instruction:
      'Add an Arduino Uno R3 and a Solderless Breadboard from the Component Library on the left.',
    wiringRecipe: [
      'Click "Arduino Uno" in the Component Library',
      'Click "Breadboard" in the Component Library',
    ],
    completed: hasArduino && hasBreadboard,
  });

  // Step 2: Power & Ground Rails
  const gndWired =
    hasRailConnection(components, wires, 'gnd', 'tn_') ||
    hasRailConnection(components, wires, 'gnd', 'bn_');
  const fiveVWired =
    hasRailConnection(components, wires, 'power-5v', 'tp_') ||
    hasRailConnection(components, wires, 'power-5v', 'bp_');

  const needs5VRail = template.components.some((c) => c.type === 'sensor-module');

  steps.push({
    id: 'guide-power-rails',
    stepNumber: steps.length + 1,
    title: needs5VRail ? 'Wire 5V & GND Power Rails' : 'Wire Shared GND Rail',
    instruction: needs5VRail
      ? 'Establish common power and ground buses on the breadboard by wiring Arduino GND to the (-) rail and 5V to the (+) rail.'
      : 'Establish a common ground return bus by wiring Arduino GND to any hole on the Breadboard (-) blue rail.',
    wiringRecipe: needs5VRail
      ? [
          'Click Arduino "GND" pin → click any Breadboard (-) rail hole',
          'Click Arduino "5V" pin → click any Breadboard (+) rail hole',
        ]
      : ['Click Arduino "GND" pin → click any Breadboard (-) rail hole'],
    completed: needs5VRail ? gndWired && fiveVWired : gndWired,
  });

  // Required LEDs from template
  const requiredLedColors = Array.from(
    new Set(
      template.components
        .filter((c) => c.type === 'led')
        .map((c) => c.props.ledColor ?? 'red')
    )
  );

  if (requiredLedColors.length > 0) {
    const presentLedColors = new Set(
      components.filter((c) => c.type === 'led').map((c) => c.props.ledColor ?? 'red')
    );
    const resistorCount = components.filter((c) => c.type === 'resistor').length;
    const allLedsPlaced = requiredLedColors.every((c) => presentLedColors.has(c));
    const enoughResistors = resistorCount >= requiredLedColors.length;

    const colorNames = requiredLedColors
      .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
      .join(', ');

    steps.push({
      id: 'guide-place-leds',
      stepNumber: steps.length + 1,
      title: `Place ${colorNames} LED(s) & Resistors`,
      instruction: `Every LED needs a 220Ω current-limiting resistor in series so it doesn't suffer overcurrent damage.`,
      wiringRecipe: [
        `Add ${colorNames} LED${requiredLedColors.length > 1 ? 's' : ''} from the library`,
        `Add ${requiredLedColors.length} × Resistor (220Ω) from the library`,
      ],
      completed: allLedsPlaced && enoughResistors,
    });

    // Individual wiring step for each LED channel
    requiredLedColors.forEach((color) => {
      const targetPin = getPinForLedColor(color, logic);
      const colorLabel = color.charAt(0).toUpperCase() + color.slice(1);
      const matchingLeds = components.filter(
        (c) => c.type === 'led' && (c.props.ledColor ?? 'red') === color
      );

      const channelComplete = matchingLeds.some((led) => {
        const p = validation.ledPaths[led.id];
        return p && p.wired && !p.reversed && p.hasResistor && p.sourcePin === targetPin;
      });

      steps.push({
        id: `guide-wire-led-${color}`,
        stepNumber: steps.length + 1,
        title: `Wire ${colorLabel} LED to ${targetPin}`,
        instruction: `Route the signal from Arduino ${targetPin} through a resistor into the ${colorLabel} LED Anode (+), and return Cathode (-) to GND.`,
        wiringRecipe: [
          `Arduino ${targetPin} → Resistor Lead A`,
          `Resistor Lead B → ${colorLabel} LED Anode (+)`,
          `${colorLabel} LED Cathode (-) → Breadboard (-) GND rail`,
        ],
        completed: channelComplete,
      });
    });
  }

  // Required Push Button
  const templateButton = template.components.find((c) => c.type === 'push-button');
  if (templateButton) {
    const buttonLabel = templateButton.props.label || 'Push Button';
    const buttons = components.filter((c) => c.type === 'push-button');
    const buttonWired = buttons.some((b) => {
      const p = validation.buttonPaths[b.id];
      return p && p.connectedPin === logic.buttonPin && p.hasReturnPath;
    });

    steps.push({
      id: 'guide-wire-button',
      stepNumber: steps.length + 1,
      title: `Add & Wire ${buttonLabel}`,
      instruction: `Connect a Push Button to digital input ${logic.buttonPin} so you can trigger interactive inputs during simulation.`,
      wiringRecipe: [
        'Add "Push Button" from the Component Library (if not placed)',
        `Arduino ${logic.buttonPin} → Push Button Pin 1`,
        'Push Button Pin 2 → Breadboard (-) GND rail',
      ],
      completed: buttonWired,
    });
  }

  // Required Sensor Module
  const templateSensor = template.components.find((c) => c.type === 'sensor-module');
  if (templateSensor) {
    const sensorLabel = templateSensor.props.label || 'IoT Sensor';
    const sensors = components.filter((c) => c.type === 'sensor-module');
    const sensorWired = sensors.some((s) => {
      const p = validation.sensorPaths[s.id];
      return p && p.powered && p.signalPin === logic.sensorPin;
    });

    steps.push({
      id: 'guide-wire-sensor',
      stepNumber: steps.length + 1,
      title: `Add & Wire ${sensorLabel}`,
      instruction: `Power the sensor with 5V & GND and connect its signal output to Arduino ${logic.sensorPin}. Set Sensor Type to "${templateSensor.props.sensorKind}" in Properties if needed.`,
      wiringRecipe: [
        'Add "IoT Sensor" from the Component Library',
        'Sensor VCC → Breadboard (+) 5V rail',
        'Sensor GND → Breadboard (-) GND rail',
        `Arduino ${logic.sensorPin} → Sensor SIG`,
      ],
      completed: sensorWired,
    });
  }

  // Required Actuator Module
  const templateActuator = template.components.find((c) => c.type === 'actuator-module');
  if (templateActuator) {
    const actLabel = templateActuator.props.label || 'IoT Actuator';
    const actuators = components.filter((c) => c.type === 'actuator-module');
    const actWired = actuators.some((a) => {
      const p = validation.actuatorPaths[a.id];
      return p && p.wiredCorrectly && p.drivePin === logic.actuatorPin;
    });

    steps.push({
      id: 'guide-wire-actuator',
      stepNumber: steps.length + 1,
      title: `Add & Wire ${actLabel}`,
      instruction: `Connect the actuator control pin to Arduino ${logic.actuatorPin} and ground return to GND.`,
      wiringRecipe: [
        'Add "IoT Actuator" from the Component Library',
        `Arduino ${logic.actuatorPin} → Actuator IN`,
        'Actuator GND → Breadboard (-) GND rail',
      ],
      completed: actWired,
    });
  }

  // Final Step: Run & Verify
  const allHardwareReady = steps.every((s) => s.completed) && validation.valid;
  steps.push({
    id: 'guide-run-verify',
    stepNumber: steps.length + 1,
    title: 'Run Simulation & Verify Real-World Twin',
    instruction:
      'Press Run in the toolbar and verify that Panel A (Circuit) and Panel B (Real-World Demonstration) stay synchronized with zero electrical errors.',
    wiringRecipe: [
      'Click the green "Run" button in the top workspace toolbar',
      'Watch LEDs and the Real-World Twin respond in sync',
    ],
    completed: allHardwareReady && isRunning,
  });

  const completedCount = steps.filter((s) => s.completed).length;
  const firstIncomplete = steps.findIndex((s) => !s.completed);
  const currentStepIndex = firstIncomplete === -1 ? steps.length - 1 : firstIncomplete;

  return {
    steps,
    completedCount,
    totalCount: steps.length,
    currentStepIndex,
    allHardwareReady,
  };
}
