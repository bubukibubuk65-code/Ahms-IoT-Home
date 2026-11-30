import {
  ActuatorKind,
  CircuitComponent,
  CircuitProject,
  DifficultyLevel,
  IoTCategory,
  LogicModeId,
  SensorKind,
  TwinSceneId,
  Wire,
} from '../engine/types';

export const IOT_CATEGORIES: IoTCategory[] = [
  'Smart Transportation',
  'Smart Homes',
  'Smart Lighting',
  'Smart Hospitals and Healthcare',
  'Smart Agriculture',
  'Smart Industries',
  'Smart Environment',
  'Smart Cities',
];

function buildTrafficComponents(includeButton = true, includeActuator = false): {
  components: CircuitComponent[];
  wires: Wire[];
} {
  const components: CircuitComponent[] = [
    { id: 'uno-1', type: 'arduino-uno', x: 36, y: 24, props: { label: 'Arduino Uno' } },
    { id: 'bb-1', type: 'breadboard', x: 274, y: 318, props: { label: 'Main Breadboard' } },
    { id: 'res-r', type: 'resistor', x: 318, y: 168, props: { label: 'R1 (Red)', resistanceOhms: 220 } },
    { id: 'res-y', type: 'resistor', x: 428, y: 168, props: { label: 'R2 (Yellow)', resistanceOhms: 220 } },
    { id: 'res-g', type: 'resistor', x: 538, y: 168, props: { label: 'R3 (Green)', resistanceOhms: 220 } },
    { id: 'led-r', type: 'led', x: 334, y: 228, props: { label: 'Red Signal', ledColor: 'red' } },
    { id: 'led-y', type: 'led', x: 444, y: 228, props: { label: 'Yellow Signal', ledColor: 'yellow' } },
    { id: 'led-g', type: 'led', x: 554, y: 228, props: { label: 'Green Signal', ledColor: 'green' } },
  ];

  const wires: Wire[] = [
    // Ground rail from Arduino GND to breadboard top - rail
    { id: 'w-gnd', fromComponentId: 'uno-1', fromTerminalId: 'GND', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' },
    { id: 'w-5v', fromComponentId: 'uno-1', fromTerminalId: '5V', toComponentId: 'bb-1', toTerminalId: 'tp_1', color: '#ef4444' },
    // Red channel: D13 -> R1 -> LED Red -> Breadboard a_3 -> tn_3 (Wait: LED cathode directly to tn_3!)
    { id: 'w-d13', fromComponentId: 'uno-1', fromTerminalId: 'D13', toComponentId: 'res-r', toTerminalId: 'termA', color: '#ef4444' },
    { id: 'w-r1-led', fromComponentId: 'res-r', fromTerminalId: 'termB', toComponentId: 'led-r', toTerminalId: 'anode', color: '#ef4444' },
    { id: 'w-ledr-gnd', fromComponentId: 'led-r', fromTerminalId: 'cathode', toComponentId: 'bb-1', toTerminalId: 'tn_3', color: '#94a3b8' },
    // Yellow channel: D12 -> R2 -> LED Yellow -> tn_9
    { id: 'w-d12', fromComponentId: 'uno-1', fromTerminalId: 'D12', toComponentId: 'res-y', toTerminalId: 'termA', color: '#f59e0b' },
    { id: 'w-r2-led', fromComponentId: 'res-y', fromTerminalId: 'termB', toComponentId: 'led-y', toTerminalId: 'anode', color: '#f59e0b' },
    { id: 'w-ledy-gnd', fromComponentId: 'led-y', fromTerminalId: 'cathode', toComponentId: 'bb-1', toTerminalId: 'tn_9', color: '#94a3b8' },
    // Green channel: D11 -> R3 -> LED Green -> tn_15
    { id: 'w-d11', fromComponentId: 'uno-1', fromTerminalId: 'D11', toComponentId: 'res-g', toTerminalId: 'termA', color: '#10b981' },
    { id: 'w-r3-led', fromComponentId: 'res-g', fromTerminalId: 'termB', toComponentId: 'led-g', toTerminalId: 'anode', color: '#10b981' },
    { id: 'w-ledg-gnd', fromComponentId: 'led-g', fromTerminalId: 'cathode', toComponentId: 'bb-1', toTerminalId: 'tn_15', color: '#94a3b8' },
  ];

  if (includeButton) {
    components.push({
      id: 'btn-1',
      type: 'push-button',
      x: 84,
      y: 236,
      props: { label: 'Pedestrian Button' },
    });
    wires.push(
      { id: 'w-btn-d2', fromComponentId: 'uno-1', fromTerminalId: 'D2', toComponentId: 'btn-1', toTerminalId: 'in', color: '#38bdf8' },
      { id: 'w-btn-gnd', fromComponentId: 'btn-1', fromTerminalId: 'out', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' }
    );
  }

  if (includeActuator) {
    components.push({
      id: 'act-1',
      type: 'actuator-module',
      x: 56,
      y: 356,
      props: { label: 'Crosswalk Beacon', actuatorKind: 'alarm-buzzer' },
    });
    wires.push(
      { id: 'w-act-in', fromComponentId: 'uno-1', fromTerminalId: 'D9', toComponentId: 'act-1', toTerminalId: 'in', color: '#a78bfa' },
      { id: 'w-act-gnd', fromComponentId: 'act-1', fromTerminalId: 'gnd', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' }
    );
  }

  return { components, wires };
}

interface SensorProjectBuilderOpts {
  id: string;
  name: string;
  category: IoTCategory;
  difficulty: DifficultyLevel;
  summary: string;
  learningGoals: string[];
  mode: LogicModeId;
  twinScene: TwinSceneId;
  sensorKind?: SensorKind;
  sensorLabel?: string;
  sensorDefault?: number;
  actuatorKind?: ActuatorKind;
  actuatorLabel?: string;
  includeButton?: boolean;
  buttonLabel?: string;
  ledSet: ('red' | 'yellow' | 'green')[];
  thresholdValue: number;
}

function createSensorProject(opts: SensorProjectBuilderOpts): CircuitProject {
  const components: CircuitComponent[] = [
    { id: 'uno-1', type: 'arduino-uno', x: 36, y: 24, props: { label: 'Arduino Uno' } },
    { id: 'bb-1', type: 'breadboard', x: 274, y: 318, props: { label: 'Main Breadboard' } },
  ];

  const wires: Wire[] = [
    { id: 'w-gnd', fromComponentId: 'uno-1', fromTerminalId: 'GND', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' },
    { id: 'w-5v', fromComponentId: 'uno-1', fromTerminalId: '5V', toComponentId: 'bb-1', toTerminalId: 'tp_1', color: '#ef4444' },
  ];

  const pinMap: Record<'red' | 'yellow' | 'green', { pin: string; x: number; wireColor: string; bbCol: number }> = {
    red: { pin: 'D13', x: 318, wireColor: '#ef4444', bbCol: 3 },
    yellow: { pin: 'D12', x: 428, wireColor: '#f59e0b', bbCol: 9 },
    green: { pin: 'D11', x: 538, wireColor: '#10b981', bbCol: 15 },
  };

  opts.ledSet.forEach((color) => {
    const cfg = pinMap[color];
    const rId = `res-${color}`;
    const lId = `led-${color}`;
    components.push(
      { id: rId, type: 'resistor', x: cfg.x, y: 168, props: { label: `R (${color})`, resistanceOhms: 220 } },
      { id: lId, type: 'led', x: cfg.x + 16, y: 228, props: { label: `${color.charAt(0).toUpperCase() + color.slice(1)} Status`, ledColor: color } }
    );
    wires.push(
      { id: `w-${cfg.pin}`, fromComponentId: 'uno-1', fromTerminalId: cfg.pin, toComponentId: rId, toTerminalId: 'termA', color: cfg.wireColor },
      { id: `w-${rId}-led`, fromComponentId: rId, fromTerminalId: 'termB', toComponentId: lId, toTerminalId: 'anode', color: cfg.wireColor },
      { id: `w-${lId}-gnd`, fromComponentId: lId, fromTerminalId: 'cathode', toComponentId: 'bb-1', toTerminalId: `tn_${cfg.bbCol}`, color: '#94a3b8' }
    );
  });

  if (opts.sensorKind) {
    components.push({
      id: 'sen-1',
      type: 'sensor-module',
      x: 42,
      y: 230,
      props: {
        label: opts.sensorLabel || 'Sensor',
        sensorKind: opts.sensorKind,
        sensorValue: opts.sensorDefault ?? 40,
      },
    });
    wires.push(
      { id: 'w-sen-vcc', fromComponentId: 'sen-1', fromTerminalId: 'vcc', toComponentId: 'bb-1', toTerminalId: 'tp_1', color: '#ef4444' },
      { id: 'w-sen-gnd', fromComponentId: 'sen-1', fromTerminalId: 'gnd', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' },
      { id: 'w-sen-sig', fromComponentId: 'uno-1', fromTerminalId: 'A0', toComponentId: 'sen-1', toTerminalId: 'sig', color: '#38bdf8' }
    );
  }

  if (opts.actuatorKind) {
    components.push({
      id: 'act-1',
      type: 'actuator-module',
      x: 42,
      y: 344,
      props: {
        label: opts.actuatorLabel || 'Actuator',
        actuatorKind: opts.actuatorKind,
      },
    });
    wires.push(
      { id: 'w-act-in', fromComponentId: 'uno-1', fromTerminalId: 'D9', toComponentId: 'act-1', toTerminalId: 'in', color: '#a78bfa' },
      { id: 'w-act-gnd', fromComponentId: 'act-1', fromTerminalId: 'gnd', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' }
    );
  }

  if (opts.includeButton) {
    components.push({
      id: 'btn-1',
      type: 'push-button',
      x: 184,
      y: 234,
      props: { label: opts.buttonLabel || 'Control Button' },
    });
    wires.push(
      { id: 'w-btn-d2', fromComponentId: 'uno-1', fromTerminalId: 'D2', toComponentId: 'btn-1', toTerminalId: 'in', color: '#38bdf8' },
      { id: 'w-btn-gnd', fromComponentId: 'btn-1', fromTerminalId: 'out', toComponentId: 'bb-1', toTerminalId: 'tn_1', color: '#94a3b8' }
    );
  }

  return {
    id: opts.id,
    name: opts.name,
    category: opts.category,
    difficulty: opts.difficulty,
    summary: opts.summary,
    learningGoals: opts.learningGoals,
    components,
    wires,
    logic: {
      mode: opts.mode,
      twinScene: opts.twinScene,
      redPin: 'D13',
      yellowPin: 'D12',
      greenPin: 'D11',
      buttonPin: 'D2',
      sensorPin: 'A0',
      actuatorPin: 'D9',
      redDurationSec: 5,
      yellowDurationSec: 2,
      greenDurationSec: 5,
      pedestrianEnabled: false,
      thresholdValue: opts.thresholdValue,
    },
  };
}

const trafficStarter = buildTrafficComponents(true, false);
const crosswalkStarter = buildTrafficComponents(true, true);

export const PROJECT_CATALOG: CircuitProject[] = [
  // 1. Smart Transportation
  {
    id: 'traffic-light-controller',
    name: 'Traffic Light Controller',
    category: 'Smart Transportation',
    difficulty: 'Beginner',
    summary:
      'Build and test a complete 3-phase traffic signal with configurable timings, series resistors, and a pedestrian crossing button synchronized to a live street intersection.',
    learningGoals: [
      'Wire Red, Yellow, and Green LEDs with 220Ω current-limiting resistors',
      'Understand Anode (+) vs Cathode (-) LED polarity and shared GND rails',
      'Trigger pedestrian crossing requests via digital input pin D2',
    ],
    components: trafficStarter.components,
    wires: trafficStarter.wires,
    logic: {
      mode: 'traffic-light',
      twinScene: 'traffic-light',
      redPin: 'D13',
      yellowPin: 'D12',
      greenPin: 'D11',
      buttonPin: 'D2',
      sensorPin: 'A0',
      actuatorPin: 'D9',
      redDurationSec: 5,
      yellowDurationSec: 2,
      greenDurationSec: 5,
      pedestrianEnabled: true,
      thresholdValue: 50,
    },
  },
  createSensorProject({
    id: 'smart-parking-detector',
    name: 'Smart Parking Bay Detector',
    category: 'Smart Transportation',
    difficulty: 'Beginner',
    summary:
      'Use an ultrasonic distance sensor to detect parked vehicles and drive overhead red/green bay availability beacons.',
    learningGoals: [
      'Read distance thresholds from an ultrasonic sensor on analog pin A0',
      'Toggle dual status LEDs based on occupancy distance',
    ],
    mode: 'smart-parking',
    twinScene: 'smart-parking',
    sensorKind: 'ultrasonic-distance',
    sensorLabel: 'Bay Ultrasonic',
    sensorDefault: 120,
    ledSet: ['red', 'green'],
    thresholdValue: 80,
  }),
  createSensorProject({
    id: 'automated-toll-gate',
    name: 'Automated Toll & Entry Gate',
    category: 'Smart Transportation',
    difficulty: 'Intermediate',
    summary:
      'Combine approach distance detection and manual override with a servo barrier arm and entry clearance lights.',
    learningGoals: [
      'Drive a servo gate actuator from digital output D9',
      'Synchronize physical barrier motion with safety signal LEDs',
    ],
    mode: 'vehicle-gate',
    twinScene: 'vehicle-gate',
    sensorKind: 'ultrasonic-distance',
    sensorLabel: 'Approach Sensor',
    sensorDefault: 140,
    actuatorKind: 'servo-gate',
    actuatorLabel: 'Barrier Servo',
    includeButton: true,
    buttonLabel: 'Manual Override',
    ledSet: ['red', 'green'],
    thresholdValue: 75,
  }),

  // 2. Smart Homes
  createSensorProject({
    id: 'automatic-sliding-door',
    name: 'Automatic Sliding Door',
    category: 'Smart Homes',
    difficulty: 'Beginner',
    summary:
      'Detect approaching residents with a PIR motion sensor to slide open a motorized home entrance with status indicators.',
    learningGoals: [
      'Interface a 5V PIR motion module with Arduino digital/analog input',
      'Control a linear door actuator with safe standby states',
    ],
    mode: 'auto-door',
    twinScene: 'auto-door',
    sensorKind: 'motion-pir',
    sensorLabel: 'PIR Motion',
    sensorDefault: 20,
    actuatorKind: 'servo-gate',
    actuatorLabel: 'Door Actuator',
    includeButton: true,
    buttonLabel: 'Door Bell / Open',
    ledSet: ['red', 'green'],
    thresholdValue: 50,
  }),
  createSensorProject({
    id: 'smart-security-alarm',
    name: 'Smart Security Intrusion Alarm',
    category: 'Smart Homes',
    difficulty: 'Intermediate',
    summary:
      'Trigger a flashing red strobe and audible siren buzzer when perimeter motion crosses the armed threshold.',
    learningGoals: [
      'Implement flashing alarm timing without blocking sensor reads',
      'Wire a buzzer actuator alongside high-visibility alert LEDs',
    ],
    mode: 'security-alarm',
    twinScene: 'security-alarm',
    sensorKind: 'motion-pir',
    sensorLabel: 'Zone PIR',
    sensorDefault: 15,
    actuatorKind: 'alarm-buzzer',
    actuatorLabel: 'Siren Buzzer',
    includeButton: true,
    buttonLabel: 'Panic / Test',
    ledSet: ['red', 'green'],
    thresholdValue: 55,
  }),
  createSensorProject({
    id: 'smart-climate-fan',
    name: 'Room Climate & Fan Control',
    category: 'Smart Homes',
    difficulty: 'Intermediate',
    summary:
      'Monitor indoor room temperature and automatically spin up the HVAC cooling fan with multi-stage thermal LEDs.',
    learningGoals: [
      'Map continuous temperature readings to multi-tier LED alerts',
      'Engage an HVAC fan actuator above comfort setpoint',
    ],
    mode: 'climate-fan',
    twinScene: 'climate-fan',
    sensorKind: 'temperature-dht',
    sensorLabel: 'Room Temp (°C)',
    sensorDefault: 23,
    actuatorKind: 'cooling-fan',
    actuatorLabel: 'HVAC Fan',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 26,
  }),

  // 3. Smart Lighting
  createSensorProject({
    id: 'motion-corridor-light',
    name: 'Motion-Sensitive Corridor Light',
    category: 'Smart Lighting',
    difficulty: 'Beginner',
    summary:
      'Conserve building electricity by energizing overhead relay lighting only when corridor motion is detected.',
    learningGoals: [
      'Use a relay lamp module to switch simulated mains lighting',
      'Combine sensor automation with a manual wall switch button',
    ],
    mode: 'motion-lighting',
    twinScene: 'motion-lighting',
    sensorKind: 'motion-pir',
    sensorLabel: 'Hallway PIR',
    sensorDefault: 10,
    actuatorKind: 'relay-lamp',
    actuatorLabel: 'Lighting Relay',
    includeButton: true,
    buttonLabel: 'Wall Switch',
    ledSet: ['green'],
    thresholdValue: 50,
  }),
  createSensorProject({
    id: 'adaptive-streetlight',
    name: 'Dusk-to-Dawn Adaptive Streetlight',
    category: 'Smart Lighting',
    difficulty: 'Intermediate',
    summary:
      'Automatically illuminate municipal streetlamps when ambient daylight drops below the dusk lux threshold.',
    learningGoals: [
      'Invert threshold logic for low-light dusk activation',
      'Verify streetlight relay & indicator synchronization',
    ],
    mode: 'adaptive-streetlight',
    twinScene: 'adaptive-streetlight',
    sensorKind: 'air-quality',
    sensorLabel: 'Ambient Light (lx)',
    sensorDefault: 65,
    actuatorKind: 'relay-lamp',
    actuatorLabel: 'Streetlamp Relay',
    ledSet: ['yellow', 'green'],
    thresholdValue: 35,
  }),

  // 4. Smart Hospitals and Healthcare
  createSensorProject({
    id: 'vaccine-cold-chain-alert',
    name: 'Medicine Cold-Chain Temp Alert',
    category: 'Smart Hospitals and Healthcare',
    difficulty: 'Intermediate',
    summary:
      'Monitor vaccine refrigerator temperature in real time, firing amber drift warnings and critical buzzer alarms outside 2°C–8°C.',
    learningGoals: [
      'Design medical-grade multi-threshold temperature alerting',
      'Drive a 3-color status tower plus audible breach alarm',
    ],
    mode: 'cold-chain',
    twinScene: 'cold-chain',
    sensorKind: 'temperature-dht',
    sensorLabel: 'Fridge Probe (°C)',
    sensorDefault: 5,
    actuatorKind: 'alarm-buzzer',
    actuatorLabel: 'Breach Siren',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 8,
  }),
  createSensorProject({
    id: 'patient-bedside-call',
    name: 'Patient Call & Bedside Alert',
    category: 'Smart Hospitals and Healthcare',
    difficulty: 'Beginner',
    summary:
      'Simulate a hospital room nurse-call circuit connecting a bedside tactile button to corridor beacons and station chimes.',
    learningGoals: [
      'Build a reliable tactile push-button alert loop on pin D2',
      'Synchronize pulsing nurse-station beacon with audible chime',
    ],
    mode: 'patient-call',
    twinScene: 'patient-call',
    actuatorKind: 'alarm-buzzer',
    actuatorLabel: 'Station Chime',
    includeButton: true,
    buttonLabel: 'Bedside Call',
    ledSet: ['red', 'green'],
    thresholdValue: 50,
  }),

  // 5. Smart Agriculture
  createSensorProject({
    id: 'automated-drip-irrigation',
    name: 'Automated Drip Irrigation',
    category: 'Smart Agriculture',
    difficulty: 'Beginner',
    summary:
      'Measure root-zone soil moisture and automatically activate a drip water pump whenever moisture falls below crop target.',
    learningGoals: [
      'Wire a soil moisture sensor across +5V, GND, and A0',
      'Automate pump actuation based on dry-soil hysteresis',
    ],
    mode: 'auto-irrigation',
    twinScene: 'auto-irrigation',
    sensorKind: 'soil-moisture',
    sensorLabel: 'Soil Probe (%)',
    sensorDefault: 28,
    actuatorKind: 'water-pump',
    actuatorLabel: 'Drip Pump',
    ledSet: ['red', 'green'],
    thresholdValue: 40,
  }),
  createSensorProject({
    id: 'greenhouse-thermal-vent',
    name: 'Greenhouse Thermal Vent Control',
    category: 'Smart Agriculture',
    difficulty: 'Intermediate',
    summary:
      'Prevent crop heat stress by opening motorized roof vents and exhaust fans when greenhouse temperature spikes.',
    learningGoals: [
      'Pair thermal sensing with mechanical vent/fan actuation',
      'Observe real-time greenhouse airflow response in the twin',
    ],
    mode: 'greenhouse-vent',
    twinScene: 'greenhouse-vent',
    sensorKind: 'temperature-dht',
    sensorLabel: 'Canopy Temp (°C)',
    sensorDefault: 24,
    actuatorKind: 'cooling-fan',
    actuatorLabel: 'Exhaust Vent',
    ledSet: ['yellow', 'green'],
    thresholdValue: 30,
  }),

  // 6. Smart Industries
  createSensorProject({
    id: 'machine-overload-monitor',
    name: 'Machine Overload & E-Stop Stack',
    category: 'Smart Industries',
    difficulty: 'Advanced',
    summary:
      'Protect industrial CNC equipment with continuous load sensing, an emergency-stop button, and an Andon red/yellow/green stack light.',
    learningGoals: [
      'Implement safety-critical Emergency Stop interlock on pin D2',
      'Drive an industrial 3-tier Andon stack beacon',
    ],
    mode: 'machine-monitor',
    twinScene: 'machine-monitor',
    sensorKind: 'air-quality',
    sensorLabel: 'Motor Load (%)',
    sensorDefault: 45,
    actuatorKind: 'alarm-buzzer',
    actuatorLabel: 'Interlock Alarm',
    includeButton: true,
    buttonLabel: 'E-Stop Button',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 80,
  }),
  createSensorProject({
    id: 'conveyor-sorting-gate',
    name: 'Automated Conveyor Sorting Gate',
    category: 'Smart Industries',
    difficulty: 'Intermediate',
    summary:
      'Detect parcels on a factory conveyor line and actuate a servo diverter arm to sort packages in real time.',
    learningGoals: [
      'Trigger high-speed servo diverter motion from proximity input',
      'Monitor active sorting state via indicator LEDs',
    ],
    mode: 'conveyor-sort',
    twinScene: 'conveyor-sort',
    sensorKind: 'ultrasonic-distance',
    sensorLabel: 'Parcel Sensor',
    sensorDefault: 90,
    actuatorKind: 'servo-gate',
    actuatorLabel: 'Diverter Arm',
    includeButton: true,
    buttonLabel: 'Manual Divert',
    ledSet: ['yellow', 'green'],
    thresholdValue: 50,
  }),

  // 7. Smart Environment
  createSensorProject({
    id: 'urban-air-quality-station',
    name: 'Urban Air-Quality (AQI) Monitor',
    category: 'Smart Environment',
    difficulty: 'Intermediate',
    summary:
      'Track particulate air quality in real time, displaying green/amber/red AQI beacons and activating air scrubbers at hazardous levels.',
    learningGoals: [
      'Classify analog sensor readings into 3-tier environmental bands',
      'Verify scrubber fan activation during AQI spikes',
    ],
    mode: 'air-quality',
    twinScene: 'air-quality',
    sensorKind: 'air-quality',
    sensorLabel: 'PM2.5 / AQI',
    sensorDefault: 42,
    actuatorKind: 'cooling-fan',
    actuatorLabel: 'Air Scrubber',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 120,
  }),
  createSensorProject({
    id: 'flood-water-level-station',
    name: 'Flood & Water-Level Warning',
    category: 'Smart Environment',
    difficulty: 'Advanced',
    summary:
      'Monitor stormwater canal height, triggering rising-water caution beacons and emergency drainage pumps before overflow.',
    learningGoals: [
      'Build multi-level flood alert telemetry on A0',
      'Automate emergency pump dispatch and siren alerts',
    ],
    mode: 'flood-warning',
    twinScene: 'flood-warning',
    sensorKind: 'water-level',
    sensorLabel: 'Canal Level (%)',
    sensorDefault: 30,
    actuatorKind: 'water-pump',
    actuatorLabel: 'Drainage Pump',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 75,
  }),

  // 8. Smart Cities
  createSensorProject({
    id: 'smart-waste-bin-monitor',
    name: 'Smart Waste Bin Fill-Level Monitor',
    category: 'Smart Cities',
    difficulty: 'Beginner',
    summary:
      'Measure municipal waste bin capacity and illuminate fill-level LEDs to signal collection trucks only when bins near capacity.',
    learningGoals: [
      'Convert fill percentage readings into municipal dispatch states',
      'Test fault handling when bin sensor power is disconnected',
    ],
    mode: 'smart-waste-bin',
    twinScene: 'smart-waste-bin',
    sensorKind: 'water-level',
    sensorLabel: 'Bin Fill (%)',
    sensorDefault: 35,
    actuatorKind: 'alarm-buzzer',
    actuatorLabel: 'Dispatch Alert',
    ledSet: ['red', 'yellow', 'green'],
    thresholdValue: 85,
  }),
  {
    id: 'intelligent-crosswalk-system',
    name: 'Intelligent Crosswalk & Beacon',
    category: 'Smart Cities',
    difficulty: 'Advanced',
    summary:
      'Combine full 3-color street signal timing with an accessible crosswalk audio beacon and pedestrian push-button queue.',
    learningGoals: [
      'Coordinate multi-pin LED traffic sequencing with audio beacon output D9',
      'Verify full breadboard power distribution and input debouncing',
    ],
    components: crosswalkStarter.components,
    wires: crosswalkStarter.wires,
    logic: {
      mode: 'smart-crosswalk',
      twinScene: 'smart-crosswalk',
      redPin: 'D13',
      yellowPin: 'D12',
      greenPin: 'D11',
      buttonPin: 'D2',
      sensorPin: 'A0',
      actuatorPin: 'D9',
      redDurationSec: 6,
      yellowDurationSec: 2,
      greenDurationSec: 5,
      pedestrianEnabled: true,
      thresholdValue: 50,
    },
  },
];
