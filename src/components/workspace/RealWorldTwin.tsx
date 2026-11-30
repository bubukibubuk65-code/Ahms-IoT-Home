import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Radio } from 'lucide-react';
import { resolveTwinLifecycle, TWIN_SCENARIO_REGISTRY } from '../../engine/twinScenarios';
import { LedColor, LogicConfig, SimulationSnapshot, TwinSceneId } from '../../engine/types';
import {
  AdaptiveStreetlightTwin,
  AutoDoorTwin,
  ClimateFanTwin,
  MotionLightingTwin,
  SecurityAlarmTwin,
} from './twins/HomeAndLightingTwins';
import {
  AutoIrrigationTwin,
  ColdChainTwin,
  GreenhouseVentTwin,
  PatientCallTwin,
} from './twins/HealthcareAndAgriTwins';
import {
  AirQualityTwin,
  ConveyorSortTwin,
  FloodWarningTwin,
  MachineMonitorTwin,
  SmartWasteBinTwin,
} from './twins/IndustryEnvCityTwins';
import {
  SmartParkingTwin,
  TrafficLightTwin,
  VehicleGateTwin,
} from './twins/TransportationTwins';
import {
  PhysicalActuatorInfo,
  PhysicalLedInfo,
  PhysicalSensorInfo,
  TwinSceneProps,
} from './twins/twinPrimitives';

interface RealWorldTwinProps {
  logic: LogicConfig;
  snapshot: SimulationSnapshot;
  onTriggerSensorValue?: (value: number) => void;
  onPulseButton?: (pressed: boolean) => void;
}

const TWIN_SCENE_MAP: Record<TwinSceneId, React.FC<TwinSceneProps>> = {
  'traffic-light': TrafficLightTwin,
  'smart-crosswalk': TrafficLightTwin,
  'smart-parking': SmartParkingTwin,
  'vehicle-gate': VehicleGateTwin,
  'auto-door': AutoDoorTwin,
  'security-alarm': SecurityAlarmTwin,
  'climate-fan': ClimateFanTwin,
  'motion-lighting': MotionLightingTwin,
  'adaptive-streetlight': AdaptiveStreetlightTwin,
  'cold-chain': ColdChainTwin,
  'patient-call': PatientCallTwin,
  'auto-irrigation': AutoIrrigationTwin,
  'greenhouse-vent': GreenhouseVentTwin,
  'machine-monitor': MachineMonitorTwin,
  'conveyor-sort': ConveyorSortTwin,
  'air-quality': AirQualityTwin,
  'flood-warning': FloodWarningTwin,
  'smart-waste-bin': SmartWasteBinTwin,
};

function getPhysicalLed(snapshot: SimulationSnapshot, color: LedColor): PhysicalLedInfo {
  const matching = Object.values(snapshot.ledStates).filter((l) => l.color === color);
  if (matching.length === 0) {
    return { lit: false, dim: false, present: false, fault: null };
  }
  const litOne = matching.find((l) => l.status === 'on' || l.status === 'dim');
  const faultOne = matching.find(
    (l) => l.status === 'overcurrent' || l.status === 'reversed' || l.status === 'unconnected'
  );
  return {
    lit: Boolean(litOne),
    dim: litOne?.status === 'dim',
    present: true,
    fault: faultOne?.issue ?? null,
  };
}

function getPrimaryActuatorActive(snapshot: SimulationSnapshot): PhysicalActuatorInfo {
  const list = Object.values(snapshot.actuatorStates);
  if (list.length === 0) return { active: false, wired: false, present: false };
  return {
    active: list.some((a) => a.active),
    wired: list.every((a) => a.wiredCorrectly),
    present: true,
  };
}

function getPrimarySensorValue(snapshot: SimulationSnapshot): PhysicalSensorInfo {
  const list = Object.values(snapshot.sensorStates);
  if (list.length === 0) return { value: 0, powered: false, present: false };
  const s = list[0];
  return {
    value: s.value,
    powered: s.powered && Boolean(s.connectedPin),
    present: true,
  };
}

export const RealWorldTwin: React.FC<RealWorldTwinProps> = ({
  logic,
  snapshot,
  onTriggerSensorValue,
  onPulseButton,
}) => {
  const red = getPhysicalLed(snapshot, 'red');
  const yellow = getPhysicalLed(snapshot, 'yellow');
  const green = getPhysicalLed(snapshot, 'green');
  const actuator = getPrimaryActuatorActive(snapshot);
  const sensor = getPrimarySensorValue(snapshot);
  const buttonPressed = Object.values(snapshot.buttonStates).some((b) => b.pressed);
  const isRunning = snapshot.status !== 'stopped';
  const hasErrors = snapshot.diagnostics.some((d) => d.severity === 'error');

  const scenario = TWIN_SCENARIO_REGISTRY[logic.twinScene];
  const lifecycle = useMemo(() => resolveTwinLifecycle(logic, snapshot), [logic, snapshot]);

  // Smooth continuous visual frame clock driven ONLY while simulation is active
  const [animTime, setAnimTime] = useState(0);
  useEffect(() => {
    if (!isRunning) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setAnimTime((prev) => prev + dt);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRunning]);

  const SceneComponent = TWIN_SCENE_MAP[logic.twinScene] ?? TrafficLightTwin;

  const stages: { key: 'before' | 'during' | 'after'; label: string }[] = [
    { key: 'before', label: `1. ${scenario.beforeLabel}` },
    { key: 'during', label: `2. ${scenario.duringLabel}` },
    { key: 'after', label: `3. ${scenario.afterLabel}` },
  ];

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            Animated Real-World View
          </h3>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {scenario.title} · {scenario.environmentName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium">
          {hasErrors && isRunning ? (
            <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 whitespace-nowrap">
              <AlertTriangle className="h-3.5 w-3.5" />
              Fault
            </span>
          ) : isRunning ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              <Radio className="h-3.5 w-3.5" />
              Live Sync
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Standby
            </span>
          )}
        </div>
      </div>

      {/* Animated Scenario Stage */}
      <div className="relative flex-1 min-h-[245px] overflow-hidden rounded-md border border-slate-800 bg-slate-950">
        <SceneComponent
          logic={logic}
          snapshot={snapshot}
          red={red}
          yellow={yellow}
          green={green}
          actuator={actuator}
          sensor={sensor}
          buttonPressed={buttonPressed}
          isRunning={isRunning}
          hasErrors={hasErrors}
          lifecycle={lifecycle}
          animTime={animTime}
          onPulseButton={onPulseButton}
          onTriggerSensorValue={onTriggerSensorValue}
        />
      </div>

      {/* Before / During / After Detection Lifecycle Bar */}
      <div className="grid grid-cols-3 gap-1 rounded-md bg-slate-100 p-1 text-[11px] dark:bg-slate-950">
        {stages.map((st) => {
          const isActive = lifecycle.stage === st.key;
          return (
            <div
              key={st.key}
              className={`truncate rounded px-2 py-1 text-center font-medium transition-colors ${
                lifecycle.stage === 'fault'
                  ? 'text-red-600/70 dark:text-red-400/70'
                  : isActive
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-sky-300'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
              title={st.label}
            >
              {st.label}
            </div>
          );
        })}
      </div>

      {/* Interactive Scenario Event Triggers */}
      {scenario.triggers.length > 0 && (onTriggerSensorValue || onPulseButton) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
            Scenario:
          </span>
          {scenario.triggers.map((trig) =>
            trig.kind === 'sensor' ? (
              <button
                key={trig.id}
                type="button"
                onClick={() => {
                  if (trig.sensorValue !== undefined) onTriggerSensorValue?.(trig.sensorValue);
                }}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-600 whitespace-nowrap"
              >
                {trig.label}
              </button>
            ) : (
              <button
                key={trig.id}
                type="button"
                onPointerDown={() => onPulseButton?.(true)}
                onPointerUp={() => onPulseButton?.(false)}
                onPointerLeave={() => onPulseButton?.(false)}
                className="rounded border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100 active:bg-sky-600 active:text-white dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-300 whitespace-nowrap"
              >
                {trig.label}
              </button>
            )
          )}
        </div>
      )}

      {/* Physical Output Truth Summary */}
      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
          {snapshot.realWorldSummary}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          {red.present && (
            <span>RED: {red.fault ? `FAULT (${red.fault})` : red.lit ? 'ON' : 'OFF'}</span>
          )}
          {yellow.present && (
            <span>
              YEL: {yellow.fault ? `FAULT (${yellow.fault})` : yellow.lit ? 'ON' : 'OFF'}
            </span>
          )}
          {green.present && (
            <span>GRN: {green.fault ? `FAULT (${green.fault})` : green.lit ? 'ON' : 'OFF'}</span>
          )}
          {actuator.present && (
            <span>
              ACTUATOR: {!actuator.wired ? 'UNWIRED' : actuator.active ? 'ACTIVE' : 'IDLE'}
            </span>
          )}
          {sensor.present && (
            <span>
              SENSOR: {sensor.powered ? `${sensor.value} ${scenario.unit}` : 'OFFLINE'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
