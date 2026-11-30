import { TutorialStep } from '../engine/types';

export interface LearningModule {
  id: string;
  chapter: string;
  title: string;
  duration: string;
  level: 'Fundamentals' | 'Core Circuits' | 'Automation';
  overview: string;
  steps: TutorialStep[];
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mod-breadboard-basics',
    chapter: '01. Hardware Foundations',
    title: 'Breadboards, Power Rails & Polarity',
    duration: '8 min',
    level: 'Fundamentals',
    overview:
      'Learn how solderless breadboards route copper strips internally, why LEDs only conduct in one direction, and how to read Arduino Uno digital and ground headers.',
    steps: [
      {
        id: 'step-bb-1',
        title: 'Horizontal Power Rails (+ and -)',
        summary:
          'The top and bottom rows marked + and - run horizontally across the entire breadboard. Connect Arduino 5V to + and Arduino GND to - once so every component shares a common reference.',
        keyConcept: 'Never connect 5V directly to GND — doing so creates a zero-resistance short circuit.',
        checklist: [
          'Wire Arduino GND to any hole on the (-) rail',
          'Wire Arduino 5V to any hole on the (+) rail',
          'Confirm no wire bridges (+) and (-) rails directly',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
      {
        id: 'step-bb-2',
        title: 'LED Polarity: Anode (+) vs Cathode (-)',
        summary:
          'Every LED is a polarized diode. Current enters through the longer Anode (+) leg and exits through the flat-edged Cathode (-) leg toward GND.',
        keyConcept: 'Reversing an LED blocks current flow — AhmsIoTHome detects reversed leads and keeps the LED dark.',
        checklist: [
          'Connect digital output signal (through a resistor) to LED Anode (+)',
          'Connect LED Cathode (-) to the shared GND (-) rail',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
    ],
  },
  {
    id: 'mod-resistors-ohms',
    chapter: '02. Circuit Protection',
    title: 'Ohm’s Law & Current-Limiting Resistors',
    duration: '10 min',
    level: 'Fundamentals',
    overview:
      'Discover why connecting an LED directly to a 5V Arduino pin causes overcurrent failure, and how a 220Ω resistor limits current safely to ~14mA.',
    steps: [
      {
        id: 'step-res-1',
        title: 'Calculating Safe Series Resistance',
        summary:
          'With a 5V digital pin and a ~2.0V LED forward voltage drop, 3V remains across the resistor. Using I = V / R, a 220Ω resistor yields 3V / 220Ω ≈ 13.6 mA — bright and safe.',
        keyConcept: 'R = (V_source - V_led) / I_target',
        checklist: [
          'Place a 220Ω or 330Ω resistor in series with every LED',
          'Test removing a resistor in the workspace to see the Overcurrent diagnostic catch it',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
    ],
  },
  {
    id: 'mod-traffic-light-guide',
    chapter: '03. Flagship Guided Build',
    title: 'Building the Synchronized Traffic Light',
    duration: '15 min',
    level: 'Core Circuits',
    overview:
      'Step-by-step walkthrough for wiring, configuring, and testing a 3-color Traffic Light with pedestrian push-button control and synchronized intersection twin.',
    steps: [
      {
        id: 'step-tl-1',
        title: 'Step 1: Wire the Three Signal Channels',
        summary:
          'Connect Arduino D13 (Red), D12 (Yellow), and D11 (Green) each through a 220Ω resistor to its respective LED Anode (+), returning all Cathodes (-) to the GND rail.',
        keyConcept: 'Pin assignments in Logic Settings must match your physical wires.',
        checklist: [
          'D13 → 220Ω Resistor → Red LED (+) → GND',
          'D12 → 220Ω Resistor → Yellow LED (+) → GND',
          'D11 → 220Ω Resistor → Green LED (+) → GND',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
      {
        id: 'step-tl-2',
        title: 'Step 2: Add Pedestrian Request Input',
        summary:
          'Wire a tactile Push Button between digital pin D2 and GND. Pressing the button during simulation queues a Walk signal for the next Red phase.',
        keyConcept: 'Real-world crosswalk beacons respond directly to your physical button press.',
        checklist: [
          'Wire Push Button Pin 1 to Arduino D2',
          'Wire Push Button Pin 2 to Breadboard GND rail',
          'Press Run and click the Push Button on the circuit canvas',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
      {
        id: 'step-tl-3',
        title: 'Step 3: Experiment with Faults & Timing',
        summary:
          'Try deleting a wire, increasing a resistor to 10kΩ, or swapping D13 and D11. Watch how both the circuit LEDs and the street traffic light respond faithfully.',
        keyConcept: 'Single source of truth: Panel B never fakes behavior if Panel A is miswired.',
        checklist: [
          'Adjust Red/Yellow/Green durations in the Logic Inspector',
          'Disconnect the Yellow wire and verify the Real-World traffic light stays dark during caution',
        ],
        recommendedProjectId: 'traffic-light-controller',
      },
    ],
  },
  {
    id: 'mod-sensors-actuators',
    chapter: '04. Real-World IoT Systems',
    title: 'Sensors, Thresholds & Closed-Loop Actuation',
    duration: '14 min',
    level: 'Automation',
    overview:
      'Move beyond timed sequences into environmental automation across Smart Agriculture, Healthcare Cold-Chain, Smart Homes, and Smart Cities.',
    steps: [
      {
        id: 'step-sa-1',
        title: 'Powering & Reading Sensor Modules',
        summary:
          'Every IoT sensor module requires three connections: VCC to 5V, GND to ground, and SIG to an Arduino input pin (A0). Without power, readings stay at zero.',
        keyConcept: 'Always validate sensor power before trusting automation logic.',
        checklist: [
          'Open Automated Drip Irrigation or Medicine Cold-Chain Alert',
          'Adjust the live environmental slider while running to cross the threshold',
          'Observe actuators (pump, servo, fan, siren) respond in real time',
        ],
        recommendedProjectId: 'automated-drip-irrigation',
      },
    ],
  },
];
