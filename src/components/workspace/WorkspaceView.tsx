import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Cpu,
  Grid,
  Lightbulb,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Square,
  Sun,
  Terminal,
  Trash2,
  Unplug,
  Zap,
} from 'lucide-react';
import { ARDUINO_DIGITAL_PINS, COMPONENT_META, WIRE_COLORS } from '../../engine/componentCatalog';
import { validateCircuit } from '../../engine/circuitValidator';
import { CppVmState, createCppVm, parseCppSketch } from '../../engine/cppInterpreter';
import { generateDefaultCppSketch } from '../../engine/cppTemplates';
import { evaluateGuidedProgress } from '../../engine/guidedBuilder';
import { stepCppRuntime, stepSimulation } from '../../engine/simulationEngine';
import {
  ActuatorKind,
  CircuitComponent,
  CircuitProject,
  ComponentType,
  LedColor,
  LogicModeId,
  SensorKind,
  SimulationSnapshot,
  Wire,
} from '../../engine/types';
import { CircuitCanvas } from './CircuitCanvas';
import { RealWorldTwin } from './RealWorldTwin';

interface WorkspaceViewProps {
  project: CircuitProject;
  referenceTemplate: CircuitProject;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSaveProject: (updated: CircuitProject) => void;
}

const LOGIC_MODES: { id: LogicModeId; label: string }[] = [
  { id: 'traffic-light', label: 'Traffic Light Sequencer' },
  { id: 'smart-crosswalk', label: 'Smart Crosswalk & Beacon' },
  { id: 'smart-parking', label: 'Smart Parking Bay Detector' },
  { id: 'vehicle-gate', label: 'Automated Toll Gate' },
  { id: 'auto-door', label: 'Automatic Sliding Door' },
  { id: 'security-alarm', label: 'Security Intrusion Alarm' },
  { id: 'climate-fan', label: 'Room Climate & Fan Control' },
  { id: 'motion-lighting', label: 'Motion Corridor Lighting' },
  { id: 'adaptive-streetlight', label: 'Adaptive Dusk Streetlight' },
  { id: 'cold-chain', label: 'Medicine Cold-Chain Alert' },
  { id: 'patient-call', label: 'Patient Bedside Call' },
  { id: 'auto-irrigation', label: 'Automated Drip Irrigation' },
  { id: 'greenhouse-vent', label: 'Greenhouse Thermal Vent' },
  { id: 'machine-monitor', label: 'Machine Overload & E-Stop' },
  { id: 'conveyor-sort', label: 'Conveyor Sorting Gate' },
  { id: 'air-quality', label: 'Urban Air-Quality Monitor' },
  { id: 'flood-warning', label: 'Flood Water-Level Warning' },
  { id: 'smart-waste-bin', label: 'Smart Waste Bin Monitor' },
];

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  project,
  referenceTemplate,
  darkMode,
  onToggleDarkMode,
  onSaveProject,
}) => {
  const [draft, setDraft] = useState<CircuitProject>(() => {
    const copy: CircuitProject = JSON.parse(JSON.stringify(project));
    if (!copy.logic.cppCode) {
      copy.logic.cppCode = generateDefaultCppSketch(copy.logic);
    }
    if (copy.logic.useCpp === undefined) {
      copy.logic.useCpp = true;
    }
    return copy;
  });
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [pedestrianQueued, setPedestrianQueued] = useState(false);
  const [pressedButtons, setPressedButtons] = useState<Set<string>>(() => new Set());
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [activeWireColor, setActiveWireColor] = useState<string>(WIRE_COLORS[0].hex);
  const [inspectorTab, setInspectorTab] = useState<
    'guide' | 'properties' | 'logic' | 'diagnostics'
  >('guide');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const cppVmRef = useRef<CppVmState | null>(null);
  const [, setVmVersion] = useState(0);

  const parsedCpp = useMemo(() => {
    const code = draft.logic.cppCode ?? generateDefaultCppSketch(draft.logic);
    return parseCppSketch(code);
  }, [draft.logic.cppCode]);

  // Sync when user opens a different project
  useEffect(() => {
    const copy: CircuitProject = JSON.parse(JSON.stringify(project));
    if (!copy.logic.cppCode) {
      copy.logic.cppCode = generateDefaultCppSketch(copy.logic);
    }
    if (copy.logic.useCpp === undefined) {
      copy.logic.useCpp = true;
    }
    setDraft(copy);
    setRunning(false);
    setElapsedSec(0);
    setPedestrianQueued(false);
    setPressedButtons(new Set());
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setInspectorTab('guide');
    cppVmRef.current = null;
  }, [project]);

  // Reset VM whenever compiled C++ program changes
  useEffect(() => {
    if (parsedCpp.program) {
      cppVmRef.current = createCppVm(parsedCpp.program);
    } else {
      cppVmRef.current = null;
    }
  }, [parsedCpp.program]);

  // Ref for deterministic simulation tick
  const runtimeRef = useRef({
    draft,
    pressedButtons,
    elapsedSec,
    pedestrianQueued,
    running,
    parsedCpp,
  });
  runtimeRef.current = {
    draft,
    pressedButtons,
    elapsedSec,
    pedestrianQueued,
    running,
    parsedCpp,
  };

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const cur = runtimeRef.current;
      const nextElapsed = Number((cur.elapsedSec + 0.1).toFixed(2));
      if (cur.draft.logic.useCpp && cur.parsedCpp.program) {
        if (!cppVmRef.current) {
          cppVmRef.current = createCppVm(cur.parsedCpp.program);
        }
        stepCppRuntime(
          cppVmRef.current,
          100,
          cur.draft.components,
          cur.draft.wires,
          cur.draft.logic,
          cur.pressedButtons
        );
        setVmVersion((v) => v + 1);
      }
      const { nextPedestrianQueued } = stepSimulation({
        components: cur.draft.components,
        wires: cur.draft.wires,
        logic: cur.draft.logic,
        pressedButtons: cur.pressedButtons,
        elapsedSec: nextElapsed,
        pedestrianQueued: cur.pedestrianQueued,
        running: true,
        cppVm: cppVmRef.current,
        cppError: cur.parsedCpp.error,
      });
      setElapsedSec(nextElapsed);
      if (nextPedestrianQueued !== cur.pedestrianQueued) {
        setPedestrianQueued(nextPedestrianQueued);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [running]);

  // Single source of truth snapshot computed from current state
  const snapshot: SimulationSnapshot = useMemo(() => {
    return stepSimulation({
      components: draft.components,
      wires: draft.wires,
      logic: draft.logic,
      pressedButtons,
      elapsedSec,
      pedestrianQueued,
      running,
      cppVm: cppVmRef.current,
      cppError: parsedCpp.error,
    }).snapshot;
  }, [draft, pressedButtons, elapsedSec, pedestrianQueued, running, parsedCpp.error]);

  // Keyboard delete shortcut for selected component/wire
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWireId) {
          setDraft((prev) => ({
            ...prev,
            wires: prev.wires.filter((w) => w.id !== selectedWireId),
          }));
          setSelectedWireId(null);
        } else if (selectedComponentId) {
          setDraft((prev) => ({
            ...prev,
            components: prev.components.filter((c) => c.id !== selectedComponentId),
            wires: prev.wires.filter(
              (w) =>
                w.fromComponentId !== selectedComponentId &&
                w.toComponentId !== selectedComponentId
            ),
          }));
          setSelectedComponentId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedComponentId, selectedWireId]);

  const validation = useMemo(() => {
    return validateCircuit(draft.components, draft.wires, draft.logic, pressedButtons);
  }, [draft.components, draft.wires, draft.logic, pressedButtons]);

  const guidedProgress = useMemo(() => {
    return evaluateGuidedProgress(
      referenceTemplate,
      draft.components,
      draft.wires,
      draft.logic,
      validation,
      running
    );
  }, [referenceTemplate, draft.components, draft.wires, draft.logic, validation, running]);

  const handleAddComponent = (
    type: ComponentType,
    presetProps?: Partial<CircuitComponent['props']>
  ) => {
    const id = `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`;
    const countOfType = draft.components.filter((c) => c.type === type).length;
    const refSensor = referenceTemplate.components.find((c) => c.type === 'sensor-module');
    const refActuator = referenceTemplate.components.find((c) => c.type === 'actuator-module');

    let smartX = 180 + (draft.components.length % 5) * 24;
    let smartY = 120 + (draft.components.length % 4) * 24;

    if (type === 'arduino-uno' && countOfType === 0) {
      smartX = 36;
      smartY = 24;
    } else if (type === 'breadboard' && countOfType === 0) {
      smartX = 274;
      smartY = 318;
    } else if (type === 'resistor') {
      smartX = 318 + (countOfType % 4) * 110;
      smartY = 168 + Math.floor(countOfType / 4) * 44;
    } else if (type === 'led') {
      smartX = 334 + (countOfType % 4) * 110;
      smartY = 228 + Math.floor(countOfType / 4) * 58;
    } else if (type === 'push-button') {
      const hasSensor = draft.components.some((c) => c.type === 'sensor-module');
      smartX = hasSensor ? 184 : 84;
      smartY = 236;
    } else if (type === 'sensor-module') {
      smartX = 42;
      smartY = 230;
    } else if (type === 'actuator-module') {
      smartX = 42;
      smartY = 344;
    } else if (type === 'power-supply') {
      smartX = 42;
      smartY = 230;
    }

    const newComp: CircuitComponent = {
      id,
      type,
      x: smartX,
      y: smartY,
      props: {
        label:
          presetProps?.label ||
          (type === 'sensor-module' && refSensor?.props.label
            ? refSensor.props.label
            : type === 'actuator-module' && refActuator?.props.label
              ? refActuator.props.label
              : COMPONENT_META[type].name),
        ledColor: presetProps?.ledColor ?? (type === 'led' ? 'red' : undefined),
        resistanceOhms: presetProps?.resistanceOhms ?? (type === 'resistor' ? 220 : undefined),
        sensorKind:
          presetProps?.sensorKind ??
          (type === 'sensor-module'
            ? refSensor?.props.sensorKind ?? 'motion-pir'
            : undefined),
        sensorValue:
          presetProps?.sensorValue ??
          (type === 'sensor-module' ? refSensor?.props.sensorValue ?? 40 : undefined),
        actuatorKind:
          presetProps?.actuatorKind ??
          (type === 'actuator-module'
            ? refActuator?.props.actuatorKind ?? 'servo-gate'
            : undefined),
      },
    };
    setDraft((prev) => ({
      ...prev,
      components: [...prev.components, newComp],
    }));
    setSelectedComponentId(id);
    setSelectedWireId(null);
  };

  const handleMoveComponent = (id: string, x: number, y: number) => {
    setDraft((prev) => ({
      ...prev,
      components: prev.components.map((c) => (c.id === id ? { ...c, x, y } : c)),
    }));
  };

  const handleAddWire = (
    fromComponentId: string,
    fromTerminalId: string,
    toComponentId: string,
    toTerminalId: string
  ) => {
    const exists = draft.wires.some(
      (w) =>
        (w.fromComponentId === fromComponentId &&
          w.fromTerminalId === fromTerminalId &&
          w.toComponentId === toComponentId &&
          w.toTerminalId === toTerminalId) ||
        (w.fromComponentId === toComponentId &&
          w.fromTerminalId === toTerminalId &&
          w.toComponentId === fromComponentId &&
          w.toTerminalId === fromTerminalId)
    );
    if (exists) return;

    const newWire: Wire = {
      id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      fromComponentId,
      fromTerminalId,
      toComponentId,
      toTerminalId,
      color: activeWireColor,
    };
    setDraft((prev) => ({ ...prev, wires: [...prev.wires, newWire] }));
  };

  const handleButtonPressChange = (buttonId: string, pressed: boolean) => {
    setPressedButtons((prev) => {
      const next = new Set(prev);
      if (pressed) next.add(buttonId);
      else next.delete(buttonId);
      return next;
    });
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSec(0);
    setPedestrianQueued(false);
    setPressedButtons(new Set());
    if (parsedCpp.program) {
      cppVmRef.current = createCppVm(parsedCpp.program);
    }
  };

  const handleSave = () => {
    onSaveProject(draft);
    setSaveFeedback('Saved to My Projects');
    window.setTimeout(() => setSaveFeedback(null), 2400);
  };

  const selectedComponent =
    draft.components.find((c) => c.id === selectedComponentId) ?? null;
  const selectedWire = draft.wires.find((w) => w.id === selectedWireId) ?? null;
  const errorCount = snapshot.diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = snapshot.diagnostics.filter((d) => d.severity === 'warning').length;

  const sensors = draft.components.filter((c) => c.type === 'sensor-module');
  const buttons = draft.components.filter((c) => c.type === 'push-button');

  return (
    <div className="mx-auto flex max-w-[1520px] flex-col gap-3 px-4 py-4">
      {/* Workspace Action & Simulation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              aria-label="Project title"
              className="w-56 sm:w-72 truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-sky-500 focus:outline-none dark:text-slate-100 dark:hover:border-slate-700"
            />
            <div className="flex items-center gap-2 px-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>{draft.category}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.difficulty}</span>
              {saveFeedback && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {saveFeedback}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Simulation Playback + Status */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Explicit Status Indicator (Icon + Text Label) */}
          <div
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
              snapshot.status === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
                : snapshot.status === 'running'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {snapshot.status === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : snapshot.status === 'running' ? (
              <Zap className="h-3.5 w-3.5" />
            ) : (
              <Square className="h-3 w-3" />
            )}
            <span className="whitespace-nowrap">
              {snapshot.status === 'error'
                ? 'Circuit Error'
                : snapshot.status === 'running'
                  ? 'Simulation Running'
                  : 'Simulation Stopped'}
            </span>
            <span className="font-mono tabular-nums opacity-75">
              {elapsedSec.toFixed(1)}s
            </span>
          </div>

          <button
            type="button"
            onClick={() => setRunning(true)}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            Run
          </button>

          <button
            type="button"
            onClick={() => setRunning(false)}
            disabled={!running}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Square className="h-3.5 w-3.5" />
            Stop
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Utility Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 dark:border-slate-700">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Wire</span>
            {WIRE_COLORS.map((wc) => (
              <button
                key={wc.hex}
                type="button"
                title={`${wc.name} wire`}
                onClick={() => setActiveWireColor(wc.hex)}
                className={`h-4 w-4 rounded-full transition-transform ${
                  activeWireColor === wc.hex
                    ? 'scale-115 ring-2 ring-sky-500 ring-offset-1 dark:ring-offset-slate-900'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: wc.hex }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
              setDraft((prev) => ({ ...prev, components: [], wires: [] }));
              setSelectedComponentId(null);
              setSelectedWireId(null);
              setInspectorTab('guide');
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            title="Clear the entire workbench to build the circuit yourself"
          >
            Start Fresh (DIY)
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setDraft((prev) => ({ ...prev, wires: [] }));
              setSelectedWireId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            title="Remove all wires so you can wire from scratch"
          >
            <Unplug className="h-3.5 w-3.5" />
            Clear Wires
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
              setDraft(JSON.parse(JSON.stringify(referenceTemplate)));
              setSelectedComponentId(null);
              setSelectedWireId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            title="Load the complete pre-wired reference circuit"
          >
            Load Reference
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle workspace theme"
            className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main 4-Zone Studio Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left: Component Library */}
        <aside className="lg:col-span-2 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Component Library
            </h2>
            <span className="text-[11px] text-slate-400">Click to add</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {[
              {
                label: 'Arduino Uno',
                sub: 'Microcontroller',
                icon: Cpu,
                onClick: () => handleAddComponent('arduino-uno'),
              },
              {
                label: 'Breadboard',
                sub: '18-col + rails',
                icon: Grid,
                onClick: () => handleAddComponent('breadboard'),
              },
              {
                label: 'Red LED',
                sub: 'Indicator (+ / -)',
                icon: Lightbulb,
                dotColor: '#ef4444',
                onClick: () => handleAddComponent('led', { label: 'Red LED', ledColor: 'red' }),
              },
              {
                label: 'Yellow LED',
                sub: 'Indicator (+ / -)',
                icon: Lightbulb,
                dotColor: '#eab308',
                onClick: () =>
                  handleAddComponent('led', { label: 'Yellow LED', ledColor: 'yellow' }),
              },
              {
                label: 'Green LED',
                sub: 'Indicator (+ / -)',
                icon: Lightbulb,
                dotColor: '#22c55e',
                onClick: () =>
                  handleAddComponent('led', { label: 'Green LED', ledColor: 'green' }),
              },
              {
                label: 'Resistor (220Ω)',
                sub: 'Current limiter',
                icon: Sliders,
                onClick: () =>
                  handleAddComponent('resistor', { label: '220Ω Resistor', resistanceOhms: 220 }),
              },
              {
                label: 'Push Button',
                sub: 'Momentary switch',
                icon: Plus,
                onClick: () => handleAddComponent('push-button', { label: 'Push Button' }),
              },
              {
                label: '5V Power Rail',
                sub: 'DC supply block',
                icon: Zap,
                onClick: () => handleAddComponent('power-supply', { label: '5V Supply' }),
              },
              {
                label: 'IoT Sensor',
                sub: 'PIR / Soil / Temp',
                icon: Plus,
                onClick: () =>
                  handleAddComponent('sensor-module', {
                    label: 'IoT Sensor',
                    sensorKind: 'motion-pir',
                    sensorValue: 50,
                  }),
              },
              {
                label: 'IoT Actuator',
                sub: 'Servo / Pump / Fan',
                icon: Plus,
                onClick: () =>
                  handleAddComponent('actuator-module', {
                    label: 'IoT Actuator',
                    actuatorKind: 'servo-gate',
                  }),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/60 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-700 dark:hover:bg-slate-800"
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    style={item.dotColor ? { color: item.dotColor } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </div>
                    <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Dual-View Stage: Panel A (Experiment) + Panel B (Real-World Twin) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            {/* Panel A: Experiment View */}
            <div className="xl:col-span-6 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Experiment View
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Interactive circuit board, wiring, and LED electrical states
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {errorCount > 0
                    ? `${errorCount} error${errorCount > 1 ? 's' : ''}`
                    : warningCount > 0
                      ? `${warningCount} warning${warningCount > 1 ? 's' : ''}`
                      : 'Circuit valid'}
                </span>
              </div>

              <div className="h-[360px] sm:h-[420px]">
                <CircuitCanvas
                  components={draft.components}
                  wires={draft.wires}
                  snapshot={snapshot}
                  selectedComponentId={selectedComponentId}
                  selectedWireId={selectedWireId}
                  activeWireColor={activeWireColor}
                  onSelectComponent={setSelectedComponentId}
                  onSelectWire={setSelectedWireId}
                  onMoveComponent={handleMoveComponent}
                  onAddWire={handleAddWire}
                  onDeleteWire={(wireId) => {
                    setDraft((prev) => ({
                      ...prev,
                      wires: prev.wires.filter((w) => w.id !== wireId),
                    }));
                    setSelectedWireId(null);
                  }}
                  onDeleteComponent={(compId) => {
                    setDraft((prev) => ({
                      ...prev,
                      components: prev.components.filter((c) => c.id !== compId),
                      wires: prev.wires.filter(
                        (w) => w.fromComponentId !== compId && w.toComponentId !== compId
                      ),
                    }));
                    setSelectedComponentId(null);
                  }}
                  onButtonPressChange={handleButtonPressChange}
                />
              </div>

              {/* Pin Telemetry & Live Circuit Diagnostics Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {[
                    draft.logic.redPin,
                    draft.logic.yellowPin,
                    draft.logic.greenPin,
                    draft.logic.buttonPin,
                    draft.logic.actuatorPin,
                  ]
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .map((pin) => {
                      const high = Boolean(snapshot.pinStates[pin]);
                      return (
                        <span
                          key={pin}
                          className={`rounded px-1.5 py-0.5 ${
                            high
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {pin}: {high ? 'HIGH' : 'LOW'}
                        </span>
                      );
                    })}
                </div>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {snapshot.statusHeadline}
                </span>
              </div>
            </div>

            {/* Panel B: Animated Real-World Demonstration View */}
            <div className="xl:col-span-6 flex flex-col gap-3">
              <RealWorldTwin
                logic={draft.logic}
                snapshot={snapshot}
                onTriggerSensorValue={(nextVal) => {
                  setDraft((prev) => ({
                    ...prev,
                    components: prev.components.map((c) =>
                      c.type === 'sensor-module'
                        ? { ...c, props: { ...c.props, sensorValue: nextVal } }
                        : c
                    ),
                  }));
                }}
                onPulseButton={(pressed) => {
                  const firstBtn = draft.components.find((c) => c.type === 'push-button');
                  if (firstBtn) {
                    handleButtonPressChange(firstBtn.id, pressed);
                  }
                }}
              />
            </div>
          </div>

          {/* Live Interactive Environment & Hardware Inputs Strip */}
          {(sensors.length > 0 || buttons.length > 0) && (
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Live Environment & Inputs
              </span>
              {buttons.map((btn) => {
                const isPressed = pressedButtons.has(btn.id);
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onPointerDown={() => handleButtonPressChange(btn.id, true)}
                    onPointerUp={() => handleButtonPressChange(btn.id, false)}
                    onPointerLeave={() => {
                      if (isPressed) handleButtonPressChange(btn.id, false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      isPressed
                        ? 'border-sky-500 bg-sky-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Hold: {btn.props.label || 'Push Button'}
                  </button>
                );
              })}

              {sensors.map((sen) => {
                const kind = sen.props.sensorKind ?? 'motion-pir';
                const max = kind === 'ultrasonic-distance' ? 200 : kind === 'air-quality' ? 250 : 100;
                const val = sen.props.sensorValue ?? 40;
                return (
                  <label key={sen.id} className="flex flex-1 min-w-[210px] items-center gap-3 text-xs">
                    <span className="whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                      {sen.props.label || 'Sensor'}:
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={max}
                      value={val}
                      onChange={(e) => {
                        const nextVal = Number(e.target.value);
                        setDraft((prev) => ({
                          ...prev,
                          components: prev.components.map((c) =>
                            c.id === sen.id
                              ? { ...c, props: { ...c.props, sensorValue: nextVal } }
                              : c
                          ),
                        }));
                      }}
                      className="flex-1 accent-sky-600"
                    />
                    <span className="w-12 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {val}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Properties, Logic & Diagnostics Inspector */}
        <aside className="lg:col-span-3 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setInspectorTab('guide')}
              className={`rounded px-1.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                inspectorTab === 'guide'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Guide ({guidedProgress.completedCount}/{guidedProgress.totalCount})
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('properties')}
              className={`rounded px-1.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                inspectorTab === 'properties'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Props
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('logic')}
              className={`rounded px-1.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                inspectorTab === 'logic'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              C++ Code
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('diagnostics')}
              className={`rounded px-1.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                inspectorTab === 'diagnostics'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Checks ({snapshot.diagnostics.length})
            </button>
          </div>

          {inspectorTab === 'guide' && (
            <div className="flex flex-col gap-3 text-xs">
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    DIY Build Progress
                  </span>
                  <span className="font-mono tabular-nums text-sky-700 dark:text-sky-400">
                    {guidedProgress.completedCount}/{guidedProgress.totalCount}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-sky-600 transition-all duration-200 dark:bg-sky-500"
                    style={{
                      width: `${Math.round(
                        (guidedProgress.completedCount / Math.max(1, guidedProgress.totalCount)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400">
                  Follow each step below to build and wire the circuit yourself. Steps check off
                  automatically when wired correctly.
                </p>
              </div>

              <div className="flex max-h-[430px] flex-col gap-2 overflow-y-auto pr-0.5">
                {guidedProgress.steps.map((step, idx) => {
                  const isCurrent = idx === guidedProgress.currentStepIndex && !step.completed;
                  return (
                    <div
                      key={step.id}
                      className={`rounded-md border p-2.5 transition-colors ${
                        step.completed
                          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                          : isCurrent
                            ? 'border-sky-400 bg-sky-50/60 dark:border-sky-700 dark:bg-sky-950/30'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                          {step.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-400 text-[10px] font-mono text-slate-600 dark:border-slate-600 dark:text-slate-300">
                              {step.stepNumber}
                            </span>
                          )}
                          <span>{step.title}</span>
                        </div>
                      </div>

                      {(isCurrent || !step.completed) && (
                        <>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {step.instruction}
                          </p>
                          <ul className="mt-2 space-y-1 rounded bg-white/80 p-2 font-mono text-[10.5px] text-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                            {step.wiringRecipe.map((line, rIdx) => (
                              <li key={rIdx}>• {line}</li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {inspectorTab === 'properties' && (
            <div className="flex flex-col gap-3 text-xs">
              {selectedWire ? (
                <div className="flex flex-col gap-3">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    Selected Wire
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 font-mono">
                    {selectedWire.fromTerminalId} → {selectedWire.toTerminalId}
                  </div>
                  <div>
                    <span className="block mb-1.5 font-medium text-slate-700 dark:text-slate-300">
                      Wire Color
                    </span>
                    <div className="flex items-center gap-2">
                      {WIRE_COLORS.map((wc) => (
                        <button
                          key={wc.hex}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              wires: prev.wires.map((w) =>
                                w.id === selectedWire.id ? { ...w, color: wc.hex } : w
                              ),
                            }))
                          }
                          className={`h-5 w-5 rounded-full ${
                            selectedWire.color === wc.hex ? 'ring-2 ring-sky-500' : ''
                          }`}
                          style={{ backgroundColor: wc.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        wires: prev.wires.filter((w) => w.id !== selectedWire.id),
                      }));
                      setSelectedWireId(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Wire
                  </button>
                </div>
              ) : selectedComponent ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {COMPONENT_META[selectedComponent.type].name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {selectedComponent.id.slice(0, 8)}
                    </span>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Label</span>
                    <input
                      type="text"
                      value={selectedComponent.props.label ?? ''}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          components: prev.components.map((c) =>
                            c.id === selectedComponent.id
                              ? { ...c, props: { ...c.props, label: e.target.value } }
                              : c
                          ),
                        }))
                      }
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </label>

                  {selectedComponent.type === 'led' && (
                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        LED Color
                      </span>
                      <select
                        value={selectedComponent.props.ledColor ?? 'red'}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            components: prev.components.map((c) =>
                              c.id === selectedComponent.id
                                ? {
                                    ...c,
                                    props: {
                                      ...c.props,
                                      ledColor: e.target.value as LedColor,
                                    },
                                  }
                                : c
                            ),
                          }))
                        }
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="red">Red</option>
                        <option value="yellow">Yellow</option>
                        <option value="green">Green</option>
                        <option value="blue">Blue</option>
                        <option value="white">White</option>
                      </select>
                    </label>
                  )}

                  {selectedComponent.type === 'resistor' && (
                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Resistance (Ω)
                      </span>
                      <select
                        value={selectedComponent.props.resistanceOhms ?? 220}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            components: prev.components.map((c) =>
                              c.id === selectedComponent.id
                                ? {
                                    ...c,
                                    props: {
                                      ...c.props,
                                      resistanceOhms: Number(e.target.value),
                                    },
                                  }
                                : c
                            ),
                          }))
                        }
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value={47}>47 Ω (Under-protected)</option>
                        <option value={100}>100 Ω</option>
                        <option value={220}>220 Ω (Standard LED)</option>
                        <option value={330}>330 Ω</option>
                        <option value={470}>470 Ω</option>
                        <option value={1000}>1,000 Ω (1 kΩ)</option>
                        <option value={10000}>10,000 Ω (10 kΩ - Dim)</option>
                      </select>
                    </label>
                  )}

                  {selectedComponent.type === 'sensor-module' && (
                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Sensor Type
                      </span>
                      <select
                        value={selectedComponent.props.sensorKind ?? 'motion-pir'}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            components: prev.components.map((c) =>
                              c.id === selectedComponent.id
                                ? {
                                    ...c,
                                    props: {
                                      ...c.props,
                                      sensorKind: e.target.value as SensorKind,
                                    },
                                  }
                                : c
                            ),
                          }))
                        }
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="motion-pir">PIR Motion</option>
                        <option value="soil-moisture">Soil Moisture (%)</option>
                        <option value="temperature-dht">Temperature (°C)</option>
                        <option value="air-quality">Air Quality / Lux</option>
                        <option value="ultrasonic-distance">Ultrasonic (cm)</option>
                        <option value="water-level">Water / Fill Level (%)</option>
                      </select>
                    </label>
                  )}

                  {selectedComponent.type === 'actuator-module' && (
                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Actuator Type
                      </span>
                      <select
                        value={selectedComponent.props.actuatorKind ?? 'servo-gate'}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            components: prev.components.map((c) =>
                              c.id === selectedComponent.id
                                ? {
                                    ...c,
                                    props: {
                                      ...c.props,
                                      actuatorKind: e.target.value as ActuatorKind,
                                    },
                                  }
                                : c
                            ),
                          }))
                        }
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="servo-gate">Servo / Gate</option>
                        <option value="water-pump">Water Pump</option>
                        <option value="cooling-fan">Cooling / Scrubber Fan</option>
                        <option value="alarm-buzzer">Alarm Buzzer</option>
                        <option value="relay-lamp">Relay Lamp</option>
                      </select>
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        components: prev.components.filter((c) => c.id !== selectedComponent.id),
                        wires: prev.wires.filter(
                          (w) =>
                            w.fromComponentId !== selectedComponent.id &&
                            w.toComponentId !== selectedComponent.id
                        ),
                      }));
                      setSelectedComponentId(null);
                    }}
                    className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Component
                  </button>
                </div>
              ) : (
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                  <div className="font-medium text-slate-800 dark:text-slate-200 mb-1">
                    No Component Selected
                  </div>
                  Click any component or wire on the Experiment View canvas to inspect or edit its
                  electrical properties.
                </div>
              )}

              {/* Quick Project Learning Goals */}
              <div className="mt-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                  Experiment Objectives
                </div>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                  {draft.learningGoals.map((goal, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-sky-600 dark:text-sky-400">0{idx + 1}.</span>
                      <span>{goal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {inspectorTab === 'logic' && (
            <div className="flex flex-col gap-3 text-xs">
              {/* Execution Mode Toggle: C++ Sketch vs Visual Settings */}
              <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      logic: {
                        ...prev.logic,
                        useCpp: true,
                        cppCode:
                          prev.logic.cppCode ?? generateDefaultCppSketch(prev.logic),
                      },
                    }))
                  }
                  className={`inline-flex items-center justify-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    draft.logic.useCpp !== false
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  C++ Sketch
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      logic: { ...prev.logic, useCpp: false },
                    }))
                  }
                  className={`inline-flex items-center justify-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    draft.logic.useCpp === false
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Visual Config
                </button>
              </div>

              {draft.logic.useCpp !== false ? (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Arduino C++ (setup / loop)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRunning(false);
                        setElapsedSec(0);
                        setDraft((prev) => ({
                          ...prev,
                          logic: {
                            ...prev.logic,
                            cppCode: generateDefaultCppSketch(prev.logic),
                          },
                        }));
                      }}
                      className="text-[11px] font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400"
                    >
                      Reset Sketch
                    </button>
                  </div>

                  {/* Compile status banner */}
                  {parsedCpp.error ? (
                    <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                      Line {parsedCpp.error.line}: {parsedCpp.error.message}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <span>C++ syntax verified</span>
                      <span className="font-mono">Ready to Run</span>
                    </div>
                  )}

                  <textarea
                    value={draft.logic.cppCode ?? generateDefaultCppSketch(draft.logic)}
                    onChange={(e) => {
                      const nextCode = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        logic: { ...prev.logic, cppCode: nextCode, useCpp: true },
                      }));
                    }}
                    spellCheck={false}
                    rows={15}
                    aria-label="Arduino C++ code editor"
                    className="w-full rounded-md border border-slate-300 bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-100 focus:border-sky-500 focus:outline-none dark:border-slate-700"
                  />

                  <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-[10.5px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    Supported: <code className="font-mono">int / float</code>,{' '}
                    <code className="font-mono">delay(sec * 1000)</code>,{' '}
                    <code className="font-mono">digitalWrite</code>,{' '}
                    <code className="font-mono">digitalRead</code>,{' '}
                    <code className="font-mono">analogRead(A0)</code>,{' '}
                    <code className="font-mono">if / else</code>,{' '}
                    <code className="font-mono">Serial.println</code>
                  </div>

                  {/* Serial Monitor */}
                  <div className="rounded-md border border-slate-200 bg-slate-950 p-2.5 text-slate-200 dark:border-slate-800">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Terminal className="h-3 w-3" />
                        Serial Monitor (9600 baud)
                      </span>
                      <span className="font-mono tabular-nums">
                        {(snapshot.serialLogs ?? []).length} lines
                      </span>
                    </div>
                    <div className="max-h-24 overflow-y-auto font-mono text-[10.5px] leading-relaxed text-emerald-300">
                      {snapshot.serialLogs && snapshot.serialLogs.length > 0 ? (
                        snapshot.serialLogs.map((line, i) => (
                          <div key={i} className="truncate">
                            &gt; {line}
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-500">
                          Waiting for Serial.println() output...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Controller Program
                    </span>
                    <select
                      value={draft.logic.mode}
                      onChange={(e) => {
                        const nextMode = e.target.value as LogicModeId;
                        setDraft((prev) => ({
                          ...prev,
                          logic: { ...prev.logic, mode: nextMode, twinScene: nextMode },
                        }));
                      }}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {LOGIC_MODES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Traffic Light Timings */}
                  {(draft.logic.mode === 'traffic-light' ||
                    draft.logic.mode === 'smart-crosswalk') && (
                    <div className="space-y-2.5 rounded-md border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        Signal Phase Durations
                      </div>
                      <label className="flex items-center justify-between gap-2">
                        <span>Red Duration</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={2}
                            max={12}
                            value={draft.logic.redDurationSec}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                logic: { ...prev.logic, redDurationSec: Number(e.target.value) },
                              }))
                            }
                            className="w-24 accent-red-500"
                          />
                          <span className="w-8 text-right font-mono tabular-nums">
                            {draft.logic.redDurationSec}s
                          </span>
                        </div>
                      </label>
                      <label className="flex items-center justify-between gap-2">
                        <span>Yellow Duration</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={1}
                            max={6}
                            value={draft.logic.yellowDurationSec}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                logic: { ...prev.logic, yellowDurationSec: Number(e.target.value) },
                              }))
                            }
                            className="w-24 accent-amber-500"
                          />
                          <span className="w-8 text-right font-mono tabular-nums">
                            {draft.logic.yellowDurationSec}s
                          </span>
                        </div>
                      </label>
                      <label className="flex items-center justify-between gap-2">
                        <span>Green Duration</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={2}
                            max={12}
                            value={draft.logic.greenDurationSec}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                logic: { ...prev.logic, greenDurationSec: Number(e.target.value) },
                              }))
                            }
                            className="w-24 accent-emerald-500"
                          />
                          <span className="w-8 text-right font-mono tabular-nums">
                            {draft.logic.greenDurationSec}s
                          </span>
                        </div>
                      </label>

                      <label className="flex items-center justify-between pt-1">
                        <span>Pedestrian Button Queue</span>
                        <input
                          type="checkbox"
                          checked={draft.logic.pedestrianEnabled}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              logic: { ...prev.logic, pedestrianEnabled: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 accent-sky-600"
                        />
                      </label>
                    </div>
                  )}

                  {/* Sensor Threshold */}
                  {draft.logic.mode !== 'traffic-light' &&
                    draft.logic.mode !== 'smart-crosswalk' &&
                    draft.logic.mode !== 'patient-call' && (
                      <label className="flex flex-col gap-1 rounded-md border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Trigger Threshold</span>
                          <span className="font-mono tabular-nums">
                            {draft.logic.thresholdValue}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={160}
                          value={draft.logic.thresholdValue}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              logic: { ...prev.logic, thresholdValue: Number(e.target.value) },
                            }))
                          }
                          className="accent-sky-600"
                        />
                      </label>
                    )}

                  {/* Pin Mapping */}
                  <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Arduino Pin Mapping
                    </div>
                    {(
                      [
                        { key: 'redPin', label: 'Red Output' },
                        { key: 'yellowPin', label: 'Yellow Output' },
                        { key: 'greenPin', label: 'Green Output' },
                        { key: 'buttonPin', label: 'Button Input' },
                        { key: 'actuatorPin', label: 'Actuator Out' },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="flex items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                        <select
                          value={draft.logic[item.key]}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              logic: { ...prev.logic, [item.key]: e.target.value },
                            }))
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          {ARDUINO_DIGITAL_PINS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        logic: {
                          ...prev.logic,
                          useCpp: true,
                          cppCode: generateDefaultCppSketch(prev.logic),
                        },
                      }))
                    }
                    className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 font-medium text-sky-700 hover:bg-sky-100 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300"
                  >
                    Sync Settings to C++ Sketch
                  </button>
                </>
              )}
            </div>
          )}

          {inspectorTab === 'diagnostics' && (
            <div className="flex flex-col gap-2 text-xs">
              {snapshot.diagnostics.length === 0 ? (
                <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">All Electrical Checks Passed</div>
                    <p className="mt-0.5 opacity-90">
                      Power rails, ground return paths, LED polarities, and series resistors are
                      verified.
                    </p>
                  </div>
                </div>
              ) : (
                snapshot.diagnostics.map((issue) => (
                  <div
                    key={issue.id}
                    onClick={() => {
                      if (issue.componentId) setSelectedComponentId(issue.componentId);
                    }}
                    className={`cursor-pointer rounded-md border p-2.5 transition-colors ${
                      issue.severity === 'error'
                        ? 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100/70 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200'
                        : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/70 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {issue.severity === 'error' ? (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{issue.title}</span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-90">{issue.detail}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
