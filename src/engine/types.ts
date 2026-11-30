export type IoTCategory =
  | 'Smart Transportation'
  | 'Smart Homes'
  | 'Smart Lighting'
  | 'Smart Hospitals and Healthcare'
  | 'Smart Agriculture'
  | 'Smart Industries'
  | 'Smart Environment'
  | 'Smart Cities';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ComponentType =
  | 'arduino-uno'
  | 'breadboard'
  | 'led'
  | 'resistor'
  | 'push-button'
  | 'power-supply'
  | 'sensor-module'
  | 'actuator-module';

export type LedColor = 'red' | 'yellow' | 'green' | 'blue' | 'white';

export type SensorKind =
  | 'motion-pir'
  | 'soil-moisture'
  | 'temperature-dht'
  | 'air-quality'
  | 'ultrasonic-distance'
  | 'water-level';

export type ActuatorKind =
  | 'servo-gate'
  | 'water-pump'
  | 'cooling-fan'
  | 'alarm-buzzer'
  | 'relay-lamp';

export type LogicModeId =
  | 'traffic-light'
  | 'smart-parking'
  | 'vehicle-gate'
  | 'auto-door'
  | 'security-alarm'
  | 'climate-fan'
  | 'motion-lighting'
  | 'adaptive-streetlight'
  | 'cold-chain'
  | 'patient-call'
  | 'auto-irrigation'
  | 'greenhouse-vent'
  | 'machine-monitor'
  | 'conveyor-sort'
  | 'air-quality'
  | 'flood-warning'
  | 'smart-waste-bin'
  | 'smart-crosswalk';

export type TwinSceneId =
  | 'traffic-light'
  | 'smart-parking'
  | 'vehicle-gate'
  | 'auto-door'
  | 'security-alarm'
  | 'climate-fan'
  | 'motion-lighting'
  | 'adaptive-streetlight'
  | 'cold-chain'
  | 'patient-call'
  | 'auto-irrigation'
  | 'greenhouse-vent'
  | 'machine-monitor'
  | 'conveyor-sort'
  | 'air-quality'
  | 'flood-warning'
  | 'smart-waste-bin'
  | 'smart-crosswalk';

export interface ComponentProps {
  label?: string;
  ledColor?: LedColor;
  resistanceOhms?: number;
  sensorKind?: SensorKind;
  sensorValue?: number;
  actuatorKind?: ActuatorKind;
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  props: ComponentProps;
}

export interface Wire {
  id: string;
  fromComponentId: string;
  fromTerminalId: string;
  toComponentId: string;
  toTerminalId: string;
  color: string;
}

export interface TerminalDef {
  id: string;
  label: string;
  rx: number;
  ry: number;
  role: 'digital' | 'analog' | 'power-5v' | 'gnd' | 'anode' | 'cathode' | 'passive' | 'signal' | 'breadboard-hole';
  internalNetGroup?: string;
}

export interface LogicConfig {
  mode: LogicModeId;
  twinScene: TwinSceneId;
  redPin: string;
  yellowPin: string;
  greenPin: string;
  buttonPin: string;
  sensorPin: string;
  actuatorPin: string;
  redDurationSec: number;
  yellowDurationSec: number;
  greenDurationSec: number;
  pedestrianEnabled: boolean;
  thresholdValue: number;
  useCpp?: boolean;
  cppCode?: string;
}

export interface CircuitProject {
  id: string;
  name: string;
  category: IoTCategory;
  difficulty: DifficultyLevel;
  summary: string;
  learningGoals: string[];
  components: CircuitComponent[];
  wires: Wire[];
  logic: LogicConfig;
  updatedAt?: string;
  isCustom?: boolean;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface DiagnosticIssue {
  id: string;
  severity: DiagnosticSeverity;
  componentId?: string;
  title: string;
  detail: string;
}

export type LedElectricalStatus =
  | 'off'
  | 'on'
  | 'dim'
  | 'overcurrent'
  | 'reversed'
  | 'unconnected';

export interface LedResolvedState {
  componentId: string;
  color: LedColor;
  label: string;
  status: LedElectricalStatus;
  brightness: number; // 0 to 1
  drivenByPin: string | null;
  hasResistor: boolean;
  resistorOhms: number | null;
  issue?: string;
}

export interface ActuatorResolvedState {
  componentId: string;
  kind: ActuatorKind;
  label: string;
  active: boolean;
  powerLevel: number; // 0 to 1
  drivenByPin: string | null;
  wiredCorrectly: boolean;
  issue?: string;
}

export interface SensorResolvedState {
  componentId: string;
  kind: SensorKind;
  label: string;
  value: number;
  connectedPin: string | null;
  powered: boolean;
  issue?: string;
}

export interface ButtonResolvedState {
  componentId: string;
  label: string;
  pressed: boolean;
  connectedPin: string | null;
  wiredToGroundOrPower: boolean;
}

export interface ValidationResult {
  valid: boolean;
  hasArduino: boolean;
  hasShortCircuit: boolean;
  issues: DiagnosticIssue[];
  ledPaths: Record<
    string,
    {
      wired: boolean;
      reversed: boolean;
      hasResistor: boolean;
      resistorOhms: number | null;
      sourcePin: string | null; // e.g. 'D13' or '5V'
      hasGroundPath: boolean;
    }
  >;
  buttonPaths: Record<
    string,
    {
      connectedPin: string | null;
      hasReturnPath: boolean;
    }
  >;
  sensorPaths: Record<
    string,
    {
      powered: boolean;
      signalPin: string | null;
    }
  >;
  actuatorPaths: Record<
    string,
    {
      wiredCorrectly: boolean;
      drivePin: string | null;
    }
  >;
}

export type SimulationStatus = 'stopped' | 'running' | 'error';

export interface TrafficPhaseInfo {
  phase: 'red' | 'yellow' | 'green' | 'pedestrian-wait' | 'fault';
  remainingSec: number;
  pedestrianQueued: boolean;
  pedestrianWalk: boolean;
}

export interface SimulationSnapshot {
  status: SimulationStatus;
  elapsedSec: number;
  pinStates: Record<string, boolean>; // true = HIGH (5V), false = LOW (0V)
  pinModes: Record<string, 'OUTPUT' | 'INPUT' | 'POWER' | 'GND'>;
  ledStates: Record<string, LedResolvedState>;
  actuatorStates: Record<string, ActuatorResolvedState>;
  sensorStates: Record<string, SensorResolvedState>;
  buttonStates: Record<string, ButtonResolvedState>;
  diagnostics: DiagnosticIssue[];
  trafficInfo: TrafficPhaseInfo;
  realWorldSummary: string;
  statusHeadline: string;
  serialLogs?: string[];
  cppError?: { line: number; message: string } | null;
}

export interface TutorialStep {
  id: string;
  title: string;
  summary: string;
  keyConcept: string;
  checklist: string[];
  recommendedProjectId?: string;
}
