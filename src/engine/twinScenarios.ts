import { LogicConfig, SimulationSnapshot, TwinSceneId } from './types';

export type LifecycleStage = 'offline' | 'fault' | 'before' | 'during' | 'after';

export interface ScenarioTriggerPreset {
  id: string;
  label: string;
  kind: 'sensor' | 'button-hold';
  sensorValue?: number;
  pressed?: boolean;
}

export interface TwinScenarioDefinition {
  id: TwinSceneId;
  title: string;
  environmentName: string;
  unit: string;
  beforeLabel: string;
  duringLabel: string;
  afterLabel: string;
  triggers: ScenarioTriggerPreset[];
}

export interface ResolvedLifecycleState {
  stage: LifecycleStage;
  stageTitle: string;
  stageDetail: string;
  sensorTriggered: boolean;
  actuatorResponding: boolean;
}

export const TWIN_SCENARIO_REGISTRY: Record<TwinSceneId, TwinScenarioDefinition> = {
  'traffic-light': {
    id: 'traffic-light',
    title: 'City Intersection Signal',
    environmentName: '2-Lane Street & Crosswalk',
    unit: 's',
    beforeLabel: 'Green Flow',
    duringLabel: 'Caution & Request',
    afterLabel: 'Red Stop & Walk',
    triggers: [
      { id: 'ped-press', label: 'Hold Pedestrian Button', kind: 'button-hold', pressed: true },
    ],
  },
  'smart-crosswalk': {
    id: 'smart-crosswalk',
    title: 'Accessible Urban Crosswalk',
    environmentName: 'Zebra Crossing & Audio Post',
    unit: 's',
    beforeLabel: 'Traffic Active',
    duringLabel: 'Request Queued',
    afterLabel: 'Walk + Beacon',
    triggers: [
      { id: 'walk-press', label: 'Hold Crosswalk Button', kind: 'button-hold', pressed: true },
    ],
  },
  'smart-parking': {
    id: 'smart-parking',
    title: 'Smart Parking Garage Bay',
    environmentName: 'Ultrasonic Bay & Beacon',
    unit: 'cm',
    beforeLabel: 'Bay Empty',
    duringLabel: 'Car Detected',
    afterLabel: 'Red Bay Occupied',
    triggers: [
      { id: 'park-car', label: 'Park Car (35 cm)', kind: 'sensor', sensorValue: 35 },
      { id: 'clear-bay', label: 'Drive Out (150 cm)', kind: 'sensor', sensorValue: 150 },
    ],
  },
  'vehicle-gate': {
    id: 'vehicle-gate',
    title: 'Automated Toll & Entry Gate',
    environmentName: 'Toll Lane & Servo Barrier',
    unit: 'cm',
    beforeLabel: 'Lane Clear',
    duringLabel: 'Car Approaches',
    afterLabel: 'Barrier Raised',
    triggers: [
      { id: 'car-approach', label: 'Car Approaches (35 cm)', kind: 'sensor', sensorValue: 35 },
      { id: 'car-exit', label: 'Car Clears (155 cm)', kind: 'sensor', sensorValue: 155 },
      { id: 'gate-btn', label: 'Hold Override', kind: 'button-hold', pressed: true },
    ],
  },
  'auto-door': {
    id: 'auto-door',
    title: 'Smart Home Sliding Entrance',
    environmentName: 'Entry Walkway & PIR Zone',
    unit: '%',
    beforeLabel: 'Door Sealed',
    duringLabel: 'Resident Detected',
    afterLabel: 'Doors Slid Open',
    triggers: [
      { id: 'person-walk', label: 'Person Walks Up (85%)', kind: 'sensor', sensorValue: 85 },
      { id: 'person-leave', label: 'Walkway Clear (10%)', kind: 'sensor', sensorValue: 10 },
      { id: 'door-bell', label: 'Hold Open Button', kind: 'button-hold', pressed: true },
    ],
  },
  'security-alarm': {
    id: 'security-alarm',
    title: 'Home Perimeter Security',
    environmentName: 'Living Room & Window Zone',
    unit: '%',
    beforeLabel: 'Armed Nominal',
    duringLabel: 'Breach Detected',
    afterLabel: 'Strobe & Siren ON',
    triggers: [
      { id: 'intruder', label: 'Simulate Intruder (85%)', kind: 'sensor', sensorValue: 85 },
      { id: 'clear-zone', label: 'Clear Zone (10%)', kind: 'sensor', sensorValue: 10 },
      { id: 'panic-btn', label: 'Hold Panic Test', kind: 'button-hold', pressed: true },
    ],
  },
  'climate-fan': {
    id: 'climate-fan',
    title: 'Room Climate & HVAC Fan',
    environmentName: 'Living Room Thermal Control',
    unit: '°C',
    beforeLabel: 'Comfort Temp',
    duringLabel: 'Heat Detected',
    afterLabel: 'HVAC Fan Cooling',
    triggers: [
      { id: 'heat-wave', label: 'Heat Wave (36°C)', kind: 'sensor', sensorValue: 36 },
      { id: 'warm-room', label: 'Warm Room (28°C)', kind: 'sensor', sensorValue: 28 },
      { id: 'cool-room', label: 'Cool Room (21°C)', kind: 'sensor', sensorValue: 21 },
    ],
  },
  'motion-lighting': {
    id: 'motion-lighting',
    title: 'Smart Building Corridor',
    environmentName: 'Hallway PIR & Relay Lamp',
    unit: '%',
    beforeLabel: 'Vacant · Lights OFF',
    duringLabel: 'Motion Sensed',
    afterLabel: 'Corridor Lit',
    triggers: [
      { id: 'enter-hall', label: 'Person Enters (85%)', kind: 'sensor', sensorValue: 85 },
      { id: 'leave-hall', label: 'Hallway Empty (10%)', kind: 'sensor', sensorValue: 10 },
      { id: 'wall-sw', label: 'Hold Wall Switch', kind: 'button-hold', pressed: true },
    ],
  },
  'adaptive-streetlight': {
    id: 'adaptive-streetlight',
    title: 'Dusk-to-Dawn Municipal Street',
    environmentName: 'Roadway & Lux Photocell',
    unit: 'lx',
    beforeLabel: 'Daylight Standby',
    duringLabel: 'Dusk Falling',
    afterLabel: 'Streetlamp Lit',
    triggers: [
      { id: 'night-fall', label: 'Nighttime (12 lx)', kind: 'sensor', sensorValue: 12 },
      { id: 'day-light', label: 'Daylight (85 lx)', kind: 'sensor', sensorValue: 85 },
    ],
  },
  'cold-chain': {
    id: 'cold-chain',
    title: 'Hospital Vaccine Cold-Chain',
    environmentName: 'Pharmacy Storage Fridge',
    unit: '°C',
    beforeLabel: 'Safe (2–8°C)',
    duringLabel: 'Temp Drift',
    afterLabel: 'Breach Alarm ON',
    triggers: [
      { id: 'door-open', label: 'Warm Excursion (14°C)', kind: 'sensor', sensorValue: 14 },
      { id: 'drift-warn', label: 'Amber Drift (9°C)', kind: 'sensor', sensorValue: 9 },
      { id: 'safe-temp', label: 'Nominal Safe (4°C)', kind: 'sensor', sensorValue: 4 },
    ],
  },
  'patient-call': {
    id: 'patient-call',
    title: 'Hospital Ward Nurse Call',
    environmentName: 'Patient Bed & Nurse Station',
    unit: 'event',
    beforeLabel: 'Ward Quiet',
    duringLabel: 'Call Pressed',
    afterLabel: 'Nurse En Route',
    triggers: [
      { id: 'call-nurse', label: 'Hold Patient Call Button', kind: 'button-hold', pressed: true },
    ],
  },
  'auto-irrigation': {
    id: 'auto-irrigation',
    title: 'Automated Drip Irrigation',
    environmentName: 'Crop Rows & Root Probe',
    unit: '%',
    beforeLabel: 'Soil Hydrated',
    duringLabel: 'Dry Soil Sensed',
    afterLabel: 'Drip Pump Watering',
    triggers: [
      { id: 'dry-soil', label: 'Dry Soil (18%)', kind: 'sensor', sensorValue: 18 },
      { id: 'wet-soil', label: 'Hydrated Soil (72%)', kind: 'sensor', sensorValue: 72 },
    ],
  },
  'greenhouse-vent': {
    id: 'greenhouse-vent',
    title: 'Greenhouse Thermal Vent',
    environmentName: 'Glasshouse Roof Louvers',
    unit: '°C',
    beforeLabel: 'Balanced Climate',
    duringLabel: 'Canopy Overheat',
    afterLabel: 'Vents Open & Exhaust',
    triggers: [
      { id: 'hot-house', label: 'Midday Heat (36°C)', kind: 'sensor', sensorValue: 36 },
      { id: 'mild-house', label: 'Cool Morning (22°C)', kind: 'sensor', sensorValue: 22 },
    ],
  },
  'machine-monitor': {
    id: 'machine-monitor',
    title: 'Industrial CNC & Andon Stack',
    environmentName: 'Factory Spindle & Interlock',
    unit: '%',
    beforeLabel: 'Spindle Nominal',
    duringLabel: 'High Load / E-Stop',
    afterLabel: 'Machine Halted',
    triggers: [
      { id: 'overload', label: 'Simulate Overload (92%)', kind: 'sensor', sensorValue: 92 },
      { id: 'caution-load', label: 'High Load (72%)', kind: 'sensor', sensorValue: 72 },
      { id: 'normal-load', label: 'Nominal Load (40%)', kind: 'sensor', sensorValue: 40 },
      { id: 'estop', label: 'Hold E-Stop', kind: 'button-hold', pressed: true },
    ],
  },
  'conveyor-sort': {
    id: 'conveyor-sort',
    title: 'Factory Conveyor Sorter',
    environmentName: 'Belt Line & Servo Diverter',
    unit: 'cm',
    beforeLabel: 'Belt Scanning',
    duringLabel: 'Parcel In Zone',
    afterLabel: 'Diverter Routing',
    triggers: [
      { id: 'parcel-near', label: 'Parcel Arrives (24 cm)', kind: 'sensor', sensorValue: 24 },
      { id: 'belt-clear', label: 'Belt Clear (110 cm)', kind: 'sensor', sensorValue: 110 },
      { id: 'divert-btn', label: 'Hold Manual Divert', kind: 'button-hold', pressed: true },
    ],
  },
  'air-quality': {
    id: 'air-quality',
    title: 'Urban Air-Quality Station',
    environmentName: 'City Park & Scrubber Unit',
    unit: 'AQI',
    beforeLabel: 'Clean Air',
    duringLabel: 'Moderate Haze',
    afterLabel: 'Scrubber Active',
    triggers: [
      { id: 'smog-spike', label: 'Smog Spike (175 AQI)', kind: 'sensor', sensorValue: 175 },
      { id: 'mod-aqi', label: 'Moderate (90 AQI)', kind: 'sensor', sensorValue: 90 },
      { id: 'fresh-wind', label: 'Fresh Breeze (28 AQI)', kind: 'sensor', sensorValue: 28 },
    ],
  },
  'flood-warning': {
    id: 'flood-warning',
    title: 'Stormwater Canal Monitor',
    environmentName: 'Embankment & Drainage Pump',
    unit: '%',
    beforeLabel: 'Canal Normal',
    duringLabel: 'Water Rising',
    afterLabel: 'Pump & Siren ON',
    triggers: [
      { id: 'storm-surge', label: 'Storm Surge (88%)', kind: 'sensor', sensorValue: 88 },
      { id: 'watch-level', label: 'Watch Level (58%)', kind: 'sensor', sensorValue: 58 },
      { id: 'drain-canal', label: 'Safe Level (24%)', kind: 'sensor', sensorValue: 24 },
    ],
  },
  'smart-waste-bin': {
    id: 'smart-waste-bin',
    title: 'Smart Waste Container',
    environmentName: 'Street Corner & Dispatch',
    unit: '%',
    beforeLabel: 'Capacity Ready',
    duringLabel: 'Filling Up',
    afterLabel: 'Full · Truck Dispatched',
    triggers: [
      { id: 'fill-bin', label: 'Fill Bin (94%)', kind: 'sensor', sensorValue: 94 },
      { id: 'half-bin', label: 'Half Full (62%)', kind: 'sensor', sensorValue: 62 },
      { id: 'empty-bin', label: 'Empty Bin (12%)', kind: 'sensor', sensorValue: 12 },
    ],
  },
};

export function resolveTwinLifecycle(
  logic: LogicConfig,
  snapshot: SimulationSnapshot
): ResolvedLifecycleState {
  const isRunning = snapshot.status !== 'stopped';
  const errors = snapshot.diagnostics.filter((d) => d.severity === 'error');
  const leds = Object.values(snapshot.ledStates);
  const actuators = Object.values(snapshot.actuatorStates);
  const sensors = Object.values(snapshot.sensorStates);
  const buttons = Object.values(snapshot.buttonStates);

  const anyLedFault = leds.some(
    (l) => l.status === 'overcurrent' || l.status === 'reversed' || l.status === 'unconnected'
  );
  const redLit = leds.some((l) => l.color === 'red' && (l.status === 'on' || l.status === 'dim'));
  const yellowLit = leds.some(
    (l) => l.color === 'yellow' && (l.status === 'on' || l.status === 'dim')
  );
  const greenLit = leds.some(
    (l) => l.color === 'green' && (l.status === 'on' || l.status === 'dim')
  );
  const actuatorActive = actuators.some((a) => a.active);
  const actuatorUnwired = actuators.some((a) => !a.wiredCorrectly);
  const sensorOffline = sensors.some((s) => !s.powered || !s.connectedPin);
  const buttonPressed = buttons.some((b) => b.pressed && Boolean(b.connectedPin) && b.wiredToGroundOrPower);

  if (!isRunning) {
    return {
      stage: 'offline',
      stageTitle: 'System Standby',
      stageDetail: 'Press Run to power the circuit and animate the real-world scenario.',
      sensorTriggered: false,
      actuatorResponding: false,
    };
  }

  if (errors.length > 0 || anyLedFault) {
    const firstIssue = errors[0]?.title || 'LED / Wiring Fault';
    return {
      stage: 'fault',
      stageTitle: firstIssue,
      stageDetail:
        errors[0]?.detail ||
        'Real-world output degraded because of a circuit wiring or polarity error.',
      sensorTriggered: false,
      actuatorResponding: false,
    };
  }

  if (sensorOffline && logic.mode !== 'traffic-light' && logic.mode !== 'smart-crosswalk' && logic.mode !== 'patient-call') {
    return {
      stage: 'fault',
      stageTitle: 'Sensor Signal Offline',
      stageDetail: 'Check sensor VCC, GND, and A0 wiring — environment events cannot be sensed.',
      sensorTriggered: false,
      actuatorResponding: false,
    };
  }

  // Traffic & Crosswalk modes
  if (logic.mode === 'traffic-light' || logic.mode === 'smart-crosswalk') {
    if (redLit || snapshot.trafficInfo.pedestrianWalk) {
      return {
        stage: 'after',
        stageTitle: snapshot.trafficInfo.pedestrianWalk ? 'Stop + Pedestrian Walk' : 'Red Stop Phase',
        stageDetail: snapshot.trafficInfo.pedestrianWalk
          ? 'Crosswalk unlocked — vehicles stopped and pedestrian beacon active.'
          : 'Red signal active — vehicles braking behind stop line.',
        sensorTriggered: snapshot.trafficInfo.pedestrianQueued || snapshot.trafficInfo.pedestrianWalk,
        actuatorResponding: redLit || actuatorActive,
      };
    }
    if (yellowLit || snapshot.trafficInfo.pedestrianQueued) {
      return {
        stage: 'during',
        stageTitle: snapshot.trafficInfo.pedestrianQueued ? 'Crossing Requested' : 'Yellow Caution',
        stageDetail: snapshot.trafficInfo.pedestrianQueued
          ? 'Pedestrian button registered — switching to safe Red phase next.'
          : 'Signal shifting to caution — vehicles decelerating.',
        sensorTriggered: true,
        actuatorResponding: yellowLit,
      };
    }
    return {
      stage: 'before',
      stageTitle: 'Green Traffic Flow',
      stageDetail: 'Green signal active — vehicles moving cleanly through intersection.',
      sensorTriggered: false,
      actuatorResponding: greenLit,
    };
  }

  // Patient Call
  if (logic.mode === 'patient-call') {
    if (buttonPressed && actuatorUnwired) {
      return {
        stage: 'fault',
        stageTitle: 'Station Chime Unwired',
        stageDetail: 'Bedside button pressed, but station chime actuator is not wired.',
        sensorTriggered: true,
        actuatorResponding: false,
      };
    }
    if (redLit || actuatorActive || buttonPressed) {
      return {
        stage: 'after',
        stageTitle: 'Nurse Call Active',
        stageDetail: 'Bedside button triggered — corridor beacon pulsing and nurse responding.',
        sensorTriggered: true,
        actuatorResponding: actuatorActive || redLit,
      };
    }
    return {
      stage: 'before',
      stageTitle: 'Monitoring Standby',
      stageDetail: 'Ward quiet — green ready light lit while awaiting bedside button.',
      sensorTriggered: false,
      actuatorResponding: false,
    };
  }

  // Sensor + Actuator projects
  const sensorVal = sensors[0]?.value ?? 0;
  const threshold = logic.thresholdValue;
  const belowModes: LogicConfig['mode'][] = [
    'smart-parking',
    'vehicle-gate',
    'adaptive-streetlight',
    'auto-irrigation',
    'conveyor-sort',
  ];
  const isBelowTrigger = belowModes.includes(logic.mode);
  const rawSensorTripped =
    logic.mode === 'cold-chain'
      ? sensorVal > threshold || sensorVal < 1
      : isBelowTrigger
        ? sensorVal <= threshold
        : sensorVal >= threshold;

  const triggered = rawSensorTripped || buttonPressed;

  if (triggered && actuatorUnwired && actuators.length > 0) {
    return {
      stage: 'during',
      stageTitle: 'Triggered · Actuator Unwired',
      stageDetail:
        'Sensor detected threshold, but physical actuator (D9/GND) is disconnected so no mechanical response occurs.',
      sensorTriggered: true,
      actuatorResponding: false,
    };
  }

  if (actuatorActive || (triggered && redLit)) {
    return {
      stage: 'after',
      stageTitle: TWIN_SCENARIO_REGISTRY[logic.twinScene].afterLabel,
      stageDetail: snapshot.realWorldSummary,
      sensorTriggered: true,
      actuatorResponding: true,
    };
  }

  if (triggered || yellowLit) {
    return {
      stage: 'during',
      stageTitle: TWIN_SCENARIO_REGISTRY[logic.twinScene].duringLabel,
      stageDetail: snapshot.realWorldSummary,
      sensorTriggered: true,
      actuatorResponding: false,
    };
  }

  return {
    stage: 'before',
    stageTitle: TWIN_SCENARIO_REGISTRY[logic.twinScene].beforeLabel,
    stageDetail: snapshot.realWorldSummary,
    sensorTriggered: false,
    actuatorResponding: false,
  };
}
