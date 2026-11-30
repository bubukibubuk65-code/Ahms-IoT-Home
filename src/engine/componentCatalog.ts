import { CircuitComponent, ComponentType, TerminalDef } from './types';

export interface ComponentMeta {
  type: ComponentType;
  name: string;
  shortDesc: string;
  width: number;
  height: number;
}

export const COMPONENT_META: Record<ComponentType, ComponentMeta> = {
  'arduino-uno': {
    type: 'arduino-uno',
    name: 'Arduino Uno R3',
    shortDesc: 'ATmega328P microcontroller with 14 digital I/O & power pins',
    width: 210,
    height: 152,
  },
  breadboard: {
    type: 'breadboard',
    name: 'Solderless Breadboard',
    shortDesc: '18-column prototyping board with +5V / GND power rails',
    width: 430,
    height: 156,
  },
  led: {
    type: 'led',
    name: 'LED Indicator',
    shortDesc: 'Polarized light-emitting diode (Anode + / Cathode -)',
    width: 46,
    height: 58,
  },
  resistor: {
    type: 'resistor',
    name: 'Resistor',
    shortDesc: 'Current-limiting axial resistor (100Ω to 10kΩ)',
    width: 76,
    height: 36,
  },
  'push-button': {
    type: 'push-button',
    name: 'Tactile Push Button',
    shortDesc: 'Momentary switch for user input and overrides',
    width: 56,
    height: 56,
  },
  'power-supply': {
    type: 'power-supply',
    name: '5V Power Terminal',
    shortDesc: 'Regulated 5V DC & GND bench rail source',
    width: 82,
    height: 54,
  },
  'sensor-module': {
    type: 'sensor-module',
    name: 'IoT Sensor Module',
    shortDesc: 'Configurable environmental sensor (PIR, Moisture, Temp, Gas, Ultrasonic)',
    width: 110,
    height: 74,
  },
  'actuator-module': {
    type: 'actuator-module',
    name: 'IoT Actuator Module',
    shortDesc: 'Output actuator (Servo, Pump, Fan, Buzzer, Relay)',
    width: 112,
    height: 74,
  },
};

export const ARDUINO_DIGITAL_PINS = [
  'D13',
  'D12',
  'D11',
  'D10',
  'D9',
  'D8',
  'D7',
  'D6',
  'D5',
  'D4',
  'D3',
  'D2',
];

const ARDUINO_TERMINALS: TerminalDef[] = [
  // Top header row (Digital Pins D13 down to D2 + GND)
  { id: 'GND_TOP', label: 'GND', rx: 22, ry: 12, role: 'gnd' },
  { id: 'D13', label: 'D13', rx: 36, ry: 12, role: 'digital' },
  { id: 'D12', label: 'D12', rx: 50, ry: 12, role: 'digital' },
  { id: 'D11', label: 'D11', rx: 64, ry: 12, role: 'digital' },
  { id: 'D10', label: 'D10', rx: 78, ry: 12, role: 'digital' },
  { id: 'D9', label: 'D9', rx: 92, ry: 12, role: 'digital' },
  { id: 'D8', label: 'D8', rx: 106, ry: 12, role: 'digital' },
  { id: 'D7', label: 'D7', rx: 124, ry: 12, role: 'digital' },
  { id: 'D6', label: 'D6', rx: 138, ry: 12, role: 'digital' },
  { id: 'D5', label: 'D5', rx: 152, ry: 12, role: 'digital' },
  { id: 'D4', label: 'D4', rx: 166, ry: 12, role: 'digital' },
  { id: 'D3', label: 'D3', rx: 180, ry: 12, role: 'digital' },
  { id: 'D2', label: 'D2', rx: 194, ry: 12, role: 'digital' },
  // Bottom header row (Power + Analog)
  { id: '5V', label: '5V', rx: 52, ry: 140, role: 'power-5v' },
  { id: 'GND', label: 'GND', rx: 72, ry: 140, role: 'gnd' },
  { id: 'GND2', label: 'GND', rx: 92, ry: 140, role: 'gnd' },
  { id: 'A0', label: 'A0', rx: 140, ry: 140, role: 'analog' },
  { id: 'A1', label: 'A1', rx: 158, ry: 140, role: 'analog' },
  { id: 'A2', label: 'A2', rx: 176, ry: 140, role: 'analog' },
];

export const BREADBOARD_COLS = 18;

const BREADBOARD_TERMINALS: TerminalDef[] = (() => {
  const list: TerminalDef[] = [];
  const startX = 36;
  const stepX = 21;

  for (let c = 1; c <= BREADBOARD_COLS; c++) {
    const rx = startX + (c - 1) * stepX;
    // Top + and - rails (every column has a hole, horizontally bridged)
    if (c % 2 === 1 || c === BREADBOARD_COLS) {
      list.push({
        id: `tp_${c}`,
        label: `+ Rail (${c})`,
        rx,
        ry: 16,
        role: 'breadboard-hole',
        internalNetGroup: 'bb_top_plus',
      });
      list.push({
        id: `tn_${c}`,
        label: `- Rail (${c})`,
        rx,
        ry: 32,
        role: 'breadboard-hole',
        internalNetGroup: 'bb_top_minus',
      });
    }

    // Top terminal strip rows a, b (vertically connected per column)
    list.push({
      id: `a_${c}`,
      label: `a${c}`,
      rx,
      ry: 56,
      role: 'breadboard-hole',
      internalNetGroup: `bb_top_col_${c}`,
    });
    list.push({
      id: `b_${c}`,
      label: `b${c}`,
      rx,
      ry: 72,
      role: 'breadboard-hole',
      internalNetGroup: `bb_top_col_${c}`,
    });

    // Bottom terminal strip rows c, d (vertically connected per column)
    list.push({
      id: `c_${c}`,
      label: `c${c}`,
      rx,
      ry: 96,
      role: 'breadboard-hole',
      internalNetGroup: `bb_bot_col_${c}`,
    });
    list.push({
      id: `d_${c}`,
      label: `d${c}`,
      rx,
      ry: 112,
      role: 'breadboard-hole',
      internalNetGroup: `bb_bot_col_${c}`,
    });

    // Bottom + and - rails
    if (c % 2 === 1 || c === BREADBOARD_COLS) {
      list.push({
        id: `bp_${c}`,
        label: `+ Bot (${c})`,
        rx,
        ry: 132,
        role: 'breadboard-hole',
        internalNetGroup: 'bb_bot_plus',
      });
      list.push({
        id: `bn_${c}`,
        label: `- Bot (${c})`,
        rx,
        ry: 146,
        role: 'breadboard-hole',
        internalNetGroup: 'bb_bot_minus',
      });
    }
  }
  return list;
})();

export function getComponentTerminals(type: ComponentType): TerminalDef[] {
  switch (type) {
    case 'arduino-uno':
      return ARDUINO_TERMINALS;
    case 'breadboard':
      return BREADBOARD_TERMINALS;
    case 'led':
      return [
        { id: 'anode', label: 'Anode (+)', rx: 14, ry: 50, role: 'anode' },
        { id: 'cathode', label: 'Cathode (-)', rx: 32, ry: 50, role: 'cathode' },
      ];
    case 'resistor':
      return [
        { id: 'termA', label: 'Lead A', rx: 6, ry: 18, role: 'passive' },
        { id: 'termB', label: 'Lead B', rx: 70, ry: 18, role: 'passive' },
      ];
    case 'push-button':
      return [
        { id: 'in', label: 'Pin 1', rx: 8, ry: 28, role: 'passive' },
        { id: 'out', label: 'Pin 2', rx: 48, ry: 28, role: 'passive' },
      ];
    case 'power-supply':
      return [
        { id: 'vcc', label: '+5V', rx: 24, ry: 46, role: 'power-5v' },
        { id: 'gnd', label: 'GND', rx: 58, ry: 46, role: 'gnd' },
      ];
    case 'sensor-module':
      return [
        { id: 'vcc', label: 'VCC', rx: 24, ry: 66, role: 'power-5v' },
        { id: 'gnd', label: 'GND', rx: 55, ry: 66, role: 'gnd' },
        { id: 'sig', label: 'SIG', rx: 86, ry: 66, role: 'signal' },
      ];
    case 'actuator-module':
      return [
        { id: 'in', label: 'IN', rx: 34, ry: 66, role: 'signal' },
        { id: 'gnd', label: 'GND', rx: 78, ry: 66, role: 'gnd' },
      ];
  }
}

export function getTerminalAbsolutePos(
  component: CircuitComponent,
  terminalId: string
): { x: number; y: number } | null {
  const terminals = getComponentTerminals(component.type);
  const term = terminals.find((t) => t.id === terminalId);
  if (!term) return null;
  return { x: component.x + term.rx, y: component.y + term.ry };
}

export const WIRE_COLORS = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Sky', hex: '#38bdf8' },
  { name: 'Slate', hex: '#94a3b8' },
  { name: 'Violet', hex: '#a78bfa' },
];
