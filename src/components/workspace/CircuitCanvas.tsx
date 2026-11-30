import React, { useEffect, useRef, useState } from 'react';
import { Trash2, Unplug, X } from 'lucide-react';
import {
  getComponentTerminals,
  getTerminalAbsolutePos,
} from '../../engine/componentCatalog';
import {
  CircuitComponent,
  LedColor,
  SimulationSnapshot,
  TerminalDef,
  Wire,
} from '../../engine/types';

interface CircuitCanvasProps {
  components: CircuitComponent[];
  wires: Wire[];
  snapshot: SimulationSnapshot;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  activeWireColor: string;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onMoveComponent: (id: string, x: number, y: number) => void;
  onAddWire: (
    fromCompId: string,
    fromTermId: string,
    toCompId: string,
    toTermId: string
  ) => void;
  onDeleteWire: (wireId: string) => void;
  onDeleteComponent: (componentId: string) => void;
  onButtonPressChange: (buttonId: string, pressed: boolean) => void;
}

const LED_HEX: Record<LedColor, { core: string; glow: string; dark: string }> = {
  red: { core: '#ef4444', glow: 'rgba(239, 68, 68, 0.85)', dark: '#7f1d1d' },
  yellow: { core: '#facc15', glow: 'rgba(250, 204, 21, 0.85)', dark: '#713f12' },
  green: { core: '#22c55e', glow: 'rgba(34, 197, 94, 0.85)', dark: '#14532d' },
  blue: { core: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)', dark: '#0c4a6e' },
  white: { core: '#f8fafc', glow: 'rgba(248, 250, 252, 0.85)', dark: '#475569' },
};

function getResistorBands(ohms: number): [string, string, string] {
  if (ohms <= 100) return ['#92400e', '#0f172a', '#92400e']; // 100: brown black brown
  if (ohms <= 220) return ['#ef4444', '#ef4444', '#92400e']; // 220: red red brown
  if (ohms <= 330) return ['#f97316', '#f97316', '#92400e']; // 330: orange orange brown
  if (ohms <= 470) return ['#eab308', '#8b5cf6', '#92400e']; // 470: yellow violet brown
  if (ohms <= 1000) return ['#92400e', '#0f172a', '#ef4444']; // 1k: brown black red
  return ['#92400e', '#0f172a', '#f97316']; // 10k: brown black orange
}

function buildWirePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const curveOffset = Math.max(24, Math.min(70, (dx + dy) * 0.28));
  const cy1 = y1 < y2 ? y1 + curveOffset : y1 - curveOffset * 0.5;
  const cy2 = y2 > y1 ? y2 - curveOffset : y2 + curveOffset * 0.5;
  return `M ${x1} ${y1} C ${x1} ${cy1}, ${x2} ${cy2}, ${x2} ${y2}`;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  components,
  wires,
  snapshot,
  selectedComponentId,
  selectedWireId,
  activeWireColor,
  onSelectComponent,
  onSelectWire,
  onMoveComponent,
  onAddWire,
  onDeleteWire,
  onDeleteComponent,
  onButtonPressChange,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [pendingWire, setPendingWire] = useState<{
    componentId: string;
    terminalId: string;
    x: number;
    y: number;
  } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredTerminal, setHoveredTerminal] = useState<{
    componentId: string;
    terminal: TerminalDef;
  } | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingWire(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const getSvgCoords = (e: React.PointerEvent | React.MouseEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = 760 / rect.width;
    const scaleY = 510 / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pos = getSvgCoords(e);
    setCursorPos(pos);
    if (dragging) {
      const clampedX = Math.max(8, Math.min(720, pos.x - dragging.offsetX));
      const clampedY = Math.max(8, Math.min(470, pos.y - dragging.offsetY));
      onMoveComponent(dragging.id, clampedX, clampedY);
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleTerminalClick = (
    e: React.MouseEvent,
    comp: CircuitComponent,
    term: TerminalDef
  ) => {
    e.stopPropagation();
    const absPos = getTerminalAbsolutePos(comp, term.id);
    if (!absPos) return;

    if (!pendingWire) {
      setPendingWire({
        componentId: comp.id,
        terminalId: term.id,
        x: absPos.x,
        y: absPos.y,
      });
      setCursorPos(absPos);
      return;
    }

    if (pendingWire.componentId === comp.id && pendingWire.terminalId === term.id) {
      setPendingWire(null);
      return;
    }

    onAddWire(pendingWire.componentId, pendingWire.terminalId, comp.id, term.id);
    setPendingWire(null);
  };

  const renderComponentBody = (comp: CircuitComponent) => {
    const isSelected = selectedComponentId === comp.id;

    switch (comp.type) {
      case 'arduino-uno': {
        const isPowered = snapshot.status !== 'stopped';
        return (
          <g>
            {/* PCB Board */}
            <rect
              x={0}
              y={0}
              width={210}
              height={152}
              rx={8}
              fill="#0c5460"
              stroke={isSelected ? '#38bdf8' : '#164e63'}
              strokeWidth={isSelected ? 2.5 : 1.5}
            />
            {/* USB Port */}
            <rect x={-6} y={48} width={22} height={36} rx={2} fill="#cbd5e1" stroke="#64748b" />
            {/* Barrel Jack */}
            <rect x={-4} y={104} width={24} height={24} rx={2} fill="#1e293b" stroke="#475569" />
            {/* ATmega328P Chip */}
            <rect x={68} y={62} width={96} height={34} rx={3} fill="#0f172a" stroke="#334155" />
            <text x={116} y={83} textAnchor="middle" fill="#94a3b8" fontSize={9} fontFamily="JetBrains Mono">
              ATmega328P
            </text>
            {/* Top & Bottom Pin Header Strips */}
            <rect x={14} y={5} width={188} height={15} rx={2} fill="#0f172a" />
            <rect x={42} y={132} width={144} height={15} rx={2} fill="#0f172a" />
            {/* Board Title */}
            <text x={68} y={46} fill="#e2e8f0" fontSize={11} fontWeight={700} fontFamily="Outfit">
              ARDUINO UNO
            </text>
            {/* Power ON LED */}
            <circle
              cx={182}
              cy={54}
              r={4}
              fill={isPowered ? '#22c55e' : '#14532d'}
            />
            <text x={170} y={57} textAnchor="end" fill="#cbd5e1" fontSize={8} fontFamily="JetBrains Mono">
              ON
            </text>
            {/* Pin Labels Top */}
            {getComponentTerminals('arduino-uno')
              .filter((t) => t.ry < 50)
              .map((t) => (
                <text
                  key={t.id}
                  x={t.rx}
                  y={29}
                  textAnchor="middle"
                  fill={snapshot.pinStates[t.id] ? '#fbbf24' : '#cbd5e1'}
                  fontSize={7}
                  fontFamily="JetBrains Mono"
                >
                  {t.label.replace('GND', 'G')}
                </text>
              ))}
            {/* Pin Labels Bottom */}
            {getComponentTerminals('arduino-uno')
              .filter((t) => t.ry > 50)
              .map((t) => (
                <text
                  key={t.id}
                  x={t.rx}
                  y={127}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={7.5}
                  fontFamily="JetBrains Mono"
                >
                  {t.label}
                </text>
              ))}
          </g>
        );
      }

      case 'breadboard': {
        return (
          <g>
            <rect
              x={0}
              y={0}
              width={430}
              height={156}
              rx={8}
              fill="#f1f5f9"
              stroke={isSelected ? '#38bdf8' : '#cbd5e1'}
              strokeWidth={isSelected ? 2.5 : 1.5}
            />
            {/* Top + and - colored guide lines */}
            <line x1={24} y1={10} x2={406} y2={10} stroke="#ef4444" strokeWidth={1.8} />
            <line x1={24} y1={38} x2={406} y2={38} stroke="#2563eb" strokeWidth={1.8} />
            {/* Center IC divider channel */}
            <rect x={16} y={80} width={398} height={8} rx={2} fill="#cbd5e1" />
            {/* Bottom + and - colored guide lines */}
            <line x1={24} y1={126} x2={406} y2={126} stroke="#ef4444" strokeWidth={1.8} />
            <line x1={24} y1={152} x2={406} y2={152} stroke="#2563eb" strokeWidth={1.8} />
            {/* Labels */}
            <text x={12} y={19} fill="#ef4444" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono">
              +
            </text>
            <text x={12} y={35} fill="#2563eb" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono">
              -
            </text>
            <text x={12} y={60} fill="#64748b" fontSize={8} fontFamily="JetBrains Mono">
              a
            </text>
            <text x={12} y={75} fill="#64748b" fontSize={8} fontFamily="JetBrains Mono">
              b
            </text>
            <text x={12} y={100} fill="#64748b" fontSize={8} fontFamily="JetBrains Mono">
              c
            </text>
            <text x={12} y={115} fill="#64748b" fontSize={8} fontFamily="JetBrains Mono">
              d
            </text>
            <text x={12} y={136} fill="#ef4444" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono">
              +
            </text>
            <text x={12} y={149} fill="#2563eb" fontSize={10} fontWeight={700} fontFamily="JetBrains Mono">
              -
            </text>
          </g>
        );
      }

      case 'led': {
        const color = comp.props.ledColor ?? 'red';
        const palette = LED_HEX[color];
        const resolved = snapshot.ledStates[comp.id];
        const isLit = resolved && (resolved.status === 'on' || resolved.status === 'dim');
        const opacity = resolved?.status === 'dim' ? 0.52 : 1;
        const hasFault =
          resolved &&
          (resolved.status === 'overcurrent' ||
            resolved.status === 'reversed' ||
            (snapshot.status !== 'stopped' && resolved.status === 'unconnected'));

        return (
          <g>
            {/* Selection frame */}
            {isSelected && (
              <rect
                x={-4}
                y={-4}
                width={54}
                height={66}
                rx={8}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.8}
                strokeDasharray="4 2"
              />
            )}
            {/* Glow aura when ON */}
            {isLit && (
              <circle
                cx={23}
                cy={19}
                r={26}
                fill={palette.glow}
                opacity={0.35 * opacity}
              />
            )}
            {/* Legs */}
            <line x1={14} y1={32} x2={14} y2={50} stroke="#cbd5e1" strokeWidth={2.5} />
            <line x1={32} y1={32} x2={32} y2={50} stroke="#94a3b8" strokeWidth={2.5} />
            {/* LED Dome */}
            <path
              d="M 11 32 L 11 19 A 12 12 0 0 1 35 19 L 35 32 Z"
              fill={isLit ? palette.core : palette.dark}
              opacity={isLit ? opacity : 0.9}
              stroke="#e2e8f0"
              strokeWidth={1.2}
            />
            {/* Rim */}
            <rect x={8} y={30} width={30} height={5} rx={2} fill={palette.core} opacity={0.85} />
            {/* Polarity + / - */}
            <text x={8} y={46} fill="#f87171" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono">
              +
            </text>
            <text x={37} y={46} fill="#94a3b8" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono">
              -
            </text>
            {/* Component label */}
            <text
              x={23}
              y={-6}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize={9}
              fontFamily="Plus Jakarta Sans"
            >
              {comp.props.label || `${color} LED`}
            </text>
            {/* Electrical Error Badge */}
            {hasFault && (
              <g transform="translate(23, -18)">
                <rect x={-26} y={-8} width={52} height={13} rx={3} fill="#dc2626" />
                <text
                  x={0}
                  y={1.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={7.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono"
                >
                  {resolved?.status === 'overcurrent'
                    ? 'NO RES'
                    : resolved?.status === 'reversed'
                      ? 'REVERSED'
                      : 'OPEN'}
                </text>
              </g>
            )}
          </g>
        );
      }

      case 'resistor': {
        const ohms = comp.props.resistanceOhms ?? 220;
        const [b1, b2, b3] = getResistorBands(ohms);
        const label = ohms >= 1000 ? `${ohms / 1000}kΩ` : `${ohms}Ω`;
        return (
          <g>
            {isSelected && (
              <rect
                x={-2}
                y={0}
                width={80}
                height={36}
                rx={6}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.8}
                strokeDasharray="4 2"
              />
            )}
            <line x1={6} y1={18} x2={70} y2={18} stroke="#cbd5e1" strokeWidth={2.5} />
            <rect x={16} y={10} width={44} height={16} rx={5} fill="#e7d3b0" stroke="#a18a68" />
            <rect x={23} y={10} width={4.5} height={16} fill={b1} />
            <rect x={31} y={10} width={4.5} height={16} fill={b2} />
            <rect x={39} y={10} width={4.5} height={16} fill={b3} />
            <rect x={50} y={10} width={4} height={16} fill="#d97706" />
            <text
              x={38}
              y={5}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize={9}
              fontFamily="JetBrains Mono"
            >
              {label}
            </text>
          </g>
        );
      }

      case 'push-button': {
        const btnState = snapshot.buttonStates[comp.id];
        const pressed = btnState?.pressed ?? false;
        return (
          <g>
            <rect
              x={8}
              y={4}
              width={40}
              height={46}
              rx={6}
              fill="#1e293b"
              stroke={isSelected ? '#38bdf8' : '#475569'}
              strokeWidth={isSelected ? 2 : 1.5}
            />
            <line x1={8} y1={28} x2={14} y2={28} stroke="#cbd5e1" strokeWidth={2.5} />
            <line x1={42} y1={28} x2={48} y2={28} stroke="#cbd5e1" strokeWidth={2.5} />
            {/* Interactive clickable plunger */}
            <circle
              cx={28}
              cy={27}
              r={pressed ? 11 : 13}
              fill={pressed ? '#0284c7' : '#ef4444'}
              stroke="#f8fafc"
              strokeWidth={1.5}
              style={{ cursor: 'pointer' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onButtonPressChange(comp.id, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onButtonPressChange(comp.id, false);
              }}
              onPointerLeave={() => {
                if (pressed) onButtonPressChange(comp.id, false);
              }}
            />
            <text
              x={28}
              y={-4}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize={9}
              fontFamily="Plus Jakarta Sans"
            >
              {comp.props.label || 'Push Button'}
            </text>
            <text
              x={28}
              y={61}
              textAnchor="middle"
              fill="#38bdf8"
              fontSize={7.5}
              fontFamily="JetBrains Mono"
            >
              {pressed ? 'PRESSED' : 'CLICK/HOLD'}
            </text>
          </g>
        );
      }

      case 'power-supply': {
        return (
          <g>
            <rect
              x={0}
              y={0}
              width={82}
              height={54}
              rx={6}
              fill="#1e293b"
              stroke={isSelected ? '#38bdf8' : '#475569'}
              strokeWidth={isSelected ? 2 : 1.5}
            />
            <text x={41} y={18} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={600}>
              5V DC
            </text>
            <text x={24} y={36} textAnchor="middle" fill="#f87171" fontSize={8} fontFamily="JetBrains Mono">
              +5V
            </text>
            <text x={58} y={36} textAnchor="middle" fill="#94a3b8" fontSize={8} fontFamily="JetBrains Mono">
              GND
            </text>
          </g>
        );
      }

      case 'sensor-module': {
        const sState = snapshot.sensorStates[comp.id];
        const powered = sState?.powered ?? false;
        const val = sState?.value ?? comp.props.sensorValue ?? 0;
        const kind = comp.props.sensorKind ?? 'motion-pir';
        const unit =
          kind === 'temperature-dht'
            ? '°C'
            : kind === 'ultrasonic-distance'
              ? 'cm'
              : kind === 'air-quality'
                ? 'AQI'
                : '%';

        return (
          <g>
            <rect
              x={0}
              y={0}
              width={110}
              height={74}
              rx={6}
              fill="#172554"
              stroke={isSelected ? '#38bdf8' : '#1e40af'}
              strokeWidth={isSelected ? 2.5 : 1.5}
            />
            <text x={55} y={16} textAnchor="middle" fill="#bfdbfe" fontSize={9.5} fontWeight={600}>
              {comp.props.label || 'Sensor'}
            </text>
            <rect x={14} y={23} width={82} height={24} rx={4} fill="#0f172a" />
            <text
              x={55}
              y={39}
              textAnchor="middle"
              fill={powered ? '#38bdf8' : '#64748b'}
              fontSize={11}
              fontWeight={600}
              fontFamily="JetBrains Mono"
            >
              {powered ? `${val} ${unit}` : 'NO PWR'}
            </text>
            <text x={24} y={58} textAnchor="middle" fill="#f87171" fontSize={7.5} fontFamily="JetBrains Mono">
              VCC
            </text>
            <text x={55} y={58} textAnchor="middle" fill="#94a3b8" fontSize={7.5} fontFamily="JetBrains Mono">
              GND
            </text>
            <text x={86} y={58} textAnchor="middle" fill="#38bdf8" fontSize={7.5} fontFamily="JetBrains Mono">
              SIG
            </text>
          </g>
        );
      }

      case 'actuator-module': {
        const aState = snapshot.actuatorStates[comp.id];
        const active = aState?.active ?? false;
        return (
          <g>
            <rect
              x={0}
              y={0}
              width={112}
              height={74}
              rx={6}
              fill="#311042"
              stroke={isSelected ? '#38bdf8' : '#6b21a8'}
              strokeWidth={isSelected ? 2.5 : 1.5}
            />
            <text x={56} y={16} textAnchor="middle" fill="#e9d5ff" fontSize={9.5} fontWeight={600}>
              {comp.props.label || 'Actuator'}
            </text>
            <rect x={16} y={23} width={80} height={24} rx={4} fill="#0f172a" />
            <text
              x={56}
              y={39}
              textAnchor="middle"
              fill={active ? '#34d399' : '#94a3b8'}
              fontSize={10}
              fontWeight={600}
              fontFamily="JetBrains Mono"
            >
              {active ? 'ACTIVE' : 'IDLE'}
            </text>
            <text x={34} y={58} textAnchor="middle" fill="#c084fc" fontSize={7.5} fontFamily="JetBrains Mono">
              IN
            </text>
            <text x={78} y={58} textAnchor="middle" fill="#94a3b8" fontSize={7.5} fontFamily="JetBrains Mono">
              GND
            </text>
          </g>
        );
      }
    }
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 circuit-grid-bg">
      {/* Subtle interactive wiring / disconnect controls */}
      {pendingWire ? (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md bg-slate-900/95 px-2.5 py-1 text-xs font-medium text-sky-300 border border-sky-500/40">
          <span>Wiring from {pendingWire.terminalId} — Click destination pin</span>
          <button
            type="button"
            onClick={() => setPendingWire(null)}
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            <X className="h-3 w-3" />
            Cancel
          </button>
        </div>
      ) : selectedWireId ? (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md bg-slate-900/95 px-2.5 py-1 text-xs border border-slate-700">
          <span className="text-slate-200">Wire selected</span>
          <button
            type="button"
            onClick={() => onDeleteWire(selectedWireId)}
            className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-500"
          >
            <Unplug className="h-3 w-3" />
            Disconnect Wire
          </button>
        </div>
      ) : selectedComponentId ? (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md bg-slate-900/95 px-2.5 py-1 text-xs border border-slate-700">
          <span className="text-slate-200">
            {components.find((c) => c.id === selectedComponentId)?.props.label || 'Part selected'}
          </span>
          <button
            type="button"
            onClick={() => onDeleteComponent(selectedComponentId)}
            className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-500"
          >
            <Trash2 className="h-3 w-3" />
            Remove Part
          </button>
        </div>
      ) : null}

      {hoveredTerminal && !pendingWire && (
        <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-md bg-slate-900/90 px-2.5 py-1 text-xs font-mono text-slate-200 border border-slate-700">
          {hoveredTerminal.terminal.label}
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox="0 0 760 510"
        className="h-full w-full"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={() => {
          if (pendingWire) {
            setPendingWire(null);
          } else {
            onSelectComponent(null);
            onSelectWire(null);
          }
        }}
      >
        {/* Render Components */}
        {components.map((comp) => {
          const terminals = getComponentTerminals(comp.type);
          return (
            <g
              key={comp.id}
              transform={`translate(${comp.x}, ${comp.y})`}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectComponent(comp.id);
                onSelectWire(null);
                const pos = getSvgCoords(e);
                setDragging({
                  id: comp.id,
                  offsetX: pos.x - comp.x,
                  offsetY: pos.y - comp.y,
                });
              }}
              style={{ cursor: dragging?.id === comp.id ? 'grabbing' : 'grab' }}
            >
              {renderComponentBody(comp)}

              {/* Clickable Terminal Sockets */}
              {terminals.map((term) => {
                const isWireStart =
                  pendingWire?.componentId === comp.id && pendingWire?.terminalId === term.id;
                const isHovered =
                  hoveredTerminal?.componentId === comp.id &&
                  hoveredTerminal?.terminal.id === term.id;
                const isActiveHigh =
                  comp.type === 'arduino-uno' && Boolean(snapshot.pinStates[term.id]);

                const r = comp.type === 'breadboard' ? 4.2 : 5;
                let fill = '#0f172a';
                if (term.role === 'power-5v') fill = '#991b1b';
                if (term.role === 'gnd') fill = '#334155';
                if (isActiveHigh) fill = '#f59e0b';
                if (isWireStart) fill = '#38bdf8';

                return (
                  <g
                    key={term.id}
                    transform={`translate(${term.rx}, ${term.ry})`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => handleTerminalClick(e, comp, term)}
                    onMouseEnter={() => setHoveredTerminal({ componentId: comp.id, terminal: term })}
                    onMouseLeave={() => setHoveredTerminal(null)}
                    style={{ cursor: 'crosshair' }}
                  >
                    {/* Generous invisible hit area */}
                    <circle r={9} fill="transparent" />
                    <circle
                      r={isHovered || isWireStart ? r + 1.5 : r}
                      fill={fill}
                      stroke={isWireStart ? '#e0f2fe' : isHovered ? '#38bdf8' : '#64748b'}
                      strokeWidth={isWireStart || isHovered ? 2 : 1.2}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Render Wires ABOVE Components so routing is crisp */}
        {wires.map((wire) => {
          const fromComp = components.find((c) => c.id === wire.fromComponentId);
          const toComp = components.find((c) => c.id === wire.toComponentId);
          if (!fromComp || !toComp) return null;
          const p1 = getTerminalAbsolutePos(fromComp, wire.fromTerminalId);
          const p2 = getTerminalAbsolutePos(toComp, wire.toTerminalId);
          if (!p1 || !p2) return null;

          const isSelected = selectedWireId === wire.id;
          const path = buildWirePath(p1.x, p1.y, p2.x, p2.y);

          return (
            <g
              key={wire.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectWire(wire.id);
                onSelectComponent(null);
              }}
              style={{ cursor: 'pointer' }}
            >
              {/* Wide hit stroke */}
              <path d={path} fill="none" stroke="transparent" strokeWidth={12} />
              {isSelected && (
                <path
                  d={path}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={6}
                  strokeLinecap="round"
                  opacity={0.7}
                />
              )}
              <path
                d={path}
                fill="none"
                stroke={wire.color}
                strokeWidth={2.8}
                strokeLinecap="round"
                opacity={0.92}
              />
              <circle cx={p1.x} cy={p1.y} r={3} fill={wire.color} />
              <circle cx={p2.x} cy={p2.y} r={3} fill={wire.color} />
            </g>
          );
        })}

        {/* Live Pending Wire Preview */}
        {pendingWire && (
          <path
            d={buildWirePath(pendingWire.x, pendingWire.y, cursorPos.x, cursorPos.y)}
            fill="none"
            stroke={activeWireColor}
            strokeWidth={2.6}
            strokeDasharray="5 4"
            strokeLinecap="round"
            pointerEvents="none"
          />
        )}
      </svg>

      {/* Bottom Legend */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-slate-400">
        <span>Drag components to move · Click any two pins to wire · Click wire to select</span>
        <span className="font-mono tabular-nums">
          {components.length} parts · {wires.length} wires
        </span>
      </div>
    </div>
  );
};
