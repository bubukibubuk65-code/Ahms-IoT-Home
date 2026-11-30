import React from 'react';
import { ResolvedLifecycleState } from '../../../engine/twinScenarios';
import { LogicConfig, SimulationSnapshot } from '../../../engine/types';

export interface PhysicalLedInfo {
  lit: boolean;
  dim: boolean;
  present: boolean;
  fault: string | null;
}

export interface PhysicalActuatorInfo {
  active: boolean;
  wired: boolean;
  present: boolean;
}

export interface PhysicalSensorInfo {
  value: number;
  powered: boolean;
  present: boolean;
}

export interface TwinSceneProps {
  logic: LogicConfig;
  snapshot: SimulationSnapshot;
  red: PhysicalLedInfo;
  yellow: PhysicalLedInfo;
  green: PhysicalLedInfo;
  actuator: PhysicalActuatorInfo;
  sensor: PhysicalSensorInfo;
  buttonPressed: boolean;
  isRunning: boolean;
  hasErrors: boolean;
  lifecycle: ResolvedLifecycleState;
  animTime: number; // smooth seconds while running, frozen when stopped
  onPulseButton?: (pressed: boolean) => void;
  onTriggerSensorValue?: (value: number) => void;
}

export const StatusTower: React.FC<{
  x: number;
  y: number;
  red: PhysicalLedInfo;
  yellow: PhysicalLedInfo;
  green: PhysicalLedInfo;
}> = ({ x, y, red, yellow, green }) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect x={0} y={0} width={54} height={24} rx={5} fill="#0b1120" stroke="#334155" />
    <circle cx={12} cy={12} r={5} fill={red.lit ? '#ef4444' : '#450a0a'} opacity={red.dim ? 0.55 : 1} />
    <circle cx={27} cy={12} r={5} fill={yellow.lit ? '#facc15' : '#422006'} opacity={yellow.dim ? 0.55 : 1} />
    <circle cx={42} cy={12} r={5} fill={green.lit ? '#22c55e' : '#052e16'} opacity={green.dim ? 0.55 : 1} />
    {red.fault && <circle cx={12} cy={12} r={7} fill="none" stroke="#f87171" strokeDasharray="2 2" />}
    {yellow.fault && <circle cx={27} cy={12} r={7} fill="none" stroke="#f87171" strokeDasharray="2 2" />}
    {green.fault && <circle cx={42} cy={12} r={7} fill="none" stroke="#f87171" strokeDasharray="2 2" />}
  </g>
);

export const FaultOverlayBanner: React.FC<{
  visible: boolean;
  title: string;
}> = ({ visible, title }) => {
  if (!visible) return null;
  return (
    <g transform="translate(14, 272)">
      <rect x={0} y={0} width={432} height={24} rx={5} fill="#450a0a" opacity={0.94} stroke="#ef4444" />
      <text x={12} y={15.5} fill="#fecaca" fontSize={10} fontWeight={600} fontFamily="JetBrains Mono">
        FAULT: {title.slice(0, 56)}
      </text>
    </g>
  );
};

export const PersonCharacter: React.FC<{
  x: number;
  y: number;
  walking?: boolean;
  animTime?: number;
  shirtColor?: string;
  scale?: number;
}> = ({ x, y, walking = false, animTime = 0, shirtColor = '#38bdf8', scale = 1 }) => {
  const swing = walking ? Math.sin(animTime * 9) * 5 : 0;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Head */}
      <circle cx={0} cy={-36} r={7} fill="#fde68a" />
      {/* Torso */}
      <rect x={-6} y={-28} width={12} height={18} rx={4} fill={shirtColor} />
      {/* Arms */}
      <line x1={-6} y1={-25} x2={-10 - swing * 0.5} y2={-12} stroke="#f8fafc" strokeWidth={3} strokeLinecap="round" />
      <line x1={6} y1={-25} x2={10 + swing * 0.5} y2={-12} stroke="#f8fafc" strokeWidth={3} strokeLinecap="round" />
      {/* Legs */}
      <line x1={-3} y1={-10} x2={-4 + swing} y2={6} stroke="#94a3b8" strokeWidth={3.5} strokeLinecap="round" />
      <line x1={3} y1={-10} x2={4 - swing} y2={6} stroke="#94a3b8" strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
};

export const SedanCar: React.FC<{
  x: number;
  y: number;
  color?: string;
  roofColor?: string;
  braking?: boolean;
  headlightsOn?: boolean;
  scale?: number;
}> = ({
  x,
  y,
  color = '#38bdf8',
  roofColor = '#0284c7',
  braking = false,
  headlightsOn = true,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <rect x={0} y={16} width={88} height={24} rx={6} fill={color} />
    <path d="M 16 16 L 28 0 L 62 0 L 74 16 Z" fill={roofColor} />
    <path d="M 30 4 L 60 4 L 68 14 L 22 14 Z" fill="#bae6fd" opacity={0.85} />
    {/* Headlights */}
    <rect x={83} y={21} width={5} height={7} rx={1} fill={headlightsOn ? '#fef08a' : '#475569'} />
    {headlightsOn && <polygon points="88,22 114,15 114,33 88,27" fill="#fef08a" opacity={0.14} />}
    {/* Brake Lights */}
    <rect x={-1} y={21} width={4} height={7} rx={1} fill={braking ? '#ef4444' : '#7f1d1d'} />
    <circle cx={20} cy={41} r={8} fill="#0f172a" stroke="#94a3b8" strokeWidth={2} />
    <circle cx={68} cy={41} r={8} fill="#0f172a" stroke="#94a3b8" strokeWidth={2} />
  </g>
);
