import React from 'react';
import {
  FaultOverlayBanner,
  SedanCar,
  StatusTower,
  TwinSceneProps,
} from './twinPrimitives';

export const MachineMonitorTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  yellow,
  green,
  actuator,
  sensor,
  buttonPressed,
  isRunning,
  lifecycle,
  animTime,
  onPulseButton,
}) => {
  const load = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 45;
  const halted = !isRunning || red.lit || (actuator.active && actuator.wired) || buttonPressed;
  const spindleAngle = !halted ? (animTime * (180 + load * 3)) % 360 : 0;
  const jitterX = isRunning && !halted && load >= logic.thresholdValue - 15 ? Math.sin(animTime * 45) * 2.5 : 0;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      <rect x={24} y={32} width={412} height={232} rx={6} fill="#162032" stroke="#334155" />
      <rect x={24} y={244} width={412} height={20} fill="#334155" />

      {/* CNC Machine Housing */}
      <g transform={`translate(${jitterX}, 0)`}>
        <rect x={64} y={84} width={224} height={160} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
        <rect x={84} y={104} width={184} height={104} rx={4} fill="#0b1120" stroke="#334155" />

        {/* Dual Rotating Spindle Gears */}
        <g transform="translate(142, 156)">
          <circle r={28} fill="#1e293b" stroke={halted ? '#ef4444' : '#38bdf8'} strokeWidth={3} />
          <g transform={`rotate(${spindleAngle})`}>
            <rect x={-4} y={-24} width={8} height={48} fill={halted ? '#ef4444' : '#38bdf8'} />
            <rect x={-24} y={-4} width={48} height={8} fill={halted ? '#ef4444' : '#38bdf8'} />
          </g>
          <circle r={8} fill="#cbd5e1" />
        </g>

        <g transform="translate(212, 156)">
          <circle r={24} fill="#1e293b" stroke={halted ? '#ef4444' : '#34d399'} strokeWidth={3} />
          <g transform={`rotate(${-spindleAngle})`}>
            <rect x={-3.5} y={-20} width={7} height={40} fill={halted ? '#ef4444' : '#34d399'} />
            <rect x={-20} y={-3.5} width={40} height={7} fill={halted ? '#ef4444' : '#34d399'} />
          </g>
          <circle r={7} fill="#cbd5e1" />
        </g>

        {/* Load Percentage Bar */}
        <rect x={84} y={218} width={184} height={12} rx={3} fill="#0b1120" />
        <rect
          x={86}
          y={220}
          width={(Math.min(100, load) / 100) * 180}
          height={8}
          rx={2}
          fill={load >= logic.thresholdValue ? '#ef4444' : load >= logic.thresholdValue - 15 ? '#facc15' : '#22c55e'}
        />
      </g>

      {/* Clickable Industrial E-Stop Pedestal */}
      <g
        transform="translate(324, 214)"
        className={onPulseButton ? 'cursor-pointer' : ''}
        onPointerDown={() => onPulseButton?.(true)}
        onPointerUp={() => onPulseButton?.(false)}
        onPointerLeave={() => onPulseButton?.(false)}
      >
        <rect x={-18} y={-10} width={36} height={38} rx={4} fill="#facc15" />
        <circle cx={0} cy={-12} r={12} fill="#ef4444" stroke="#f8fafc" strokeWidth={1.5} />
        <text x={0} y={14} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={700} fontFamily="JetBrains Mono">
          E-STOP
        </text>
      </g>

      {/* Tall 3-Color Andon Stack Tower */}
      <rect x={372} y={76} width={34} height={116} rx={6} fill="#0b0f19" stroke="#334155" strokeWidth={2} />
      <rect x={385} y={192} width={8} height={52} fill="#475569" />
      <circle cx={389} cy={98} r={11} fill={red.lit ? '#ef4444' : '#450a0a'} />
      <circle cx={389} cy={134} r={11} fill={yellow.lit ? '#facc15' : '#422006'} />
      <circle cx={389} cy={170} r={11} fill={green.lit ? '#22c55e' : '#052e16'} />

      <text x={40} y={52} fill={halted && isRunning ? '#fca5a5' : '#f8fafc'} fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={40} y={68} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        MOTOR LOAD: {sensor.powered ? `${load}%` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const ConveyorSortTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  yellow,
  green,
  actuator,
  sensor,
  isRunning,
  lifecycle,
  animTime,
  onTriggerSensorValue,
}) => {
  const distCm = sensor.present && sensor.powered ? Math.max(10, Math.min(140, sensor.value)) : 95;
  const parcelInZone = distCm <= logic.thresholdValue;
  const diverterActive = isRunning && actuator.active && actuator.wired;
  const boxX = 248 - distCm * 1.35;
  const beltTick = isRunning ? (animTime * 48) % 32 : 0;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />

      {/* Main Conveyor Belt */}
      <rect x={28} y={142} width={404} height={48} rx={24} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      {/* Moving Rollers */}
      {[56, 88, 120, 152, 184, 216, 248, 280, 312, 344, 376, 408].map((rx) => (
        <circle key={rx} cx={rx} cy={166} r={9} fill="#334155" stroke="#64748b" />
      ))}
      {[56, 88, 120, 152, 184, 216, 248, 280, 312, 344, 376].map((tx) => (
        <rect key={tx} x={tx + beltTick * 0.5} y={139} width={10} height={4} fill="#38bdf8" opacity={0.65} />
      ))}

      {/* Lane B Diverter Chute */}
      <path d="M 272 190 L 340 272 L 404 272 L 326 190 Z" fill="#172536" stroke="#334155" />
      <text x={370} y={260} textAnchor="middle" fill="#64748b" fontSize={9.5} fontFamily="JetBrains Mono">
        LANE B
      </text>

      {/* Ultrasonic Parcel Scanner */}
      <rect x={236} y={76} width={28} height={24} rx={4} fill="#1d4ed8" />
      {sensor.powered && isRunning && (
        <polygon points="250,100 228,142 272,142" fill={parcelInZone ? '#facc15' : '#38bdf8'} opacity={0.28} />
      )}

      {/* Pneumatic Servo Diverter Arm */}
      <g transform="translate(274, 146)">
        <circle r={10} fill="#f59e0b" />
        <g
          style={{
            transform: diverterActive ? 'rotate(42deg)' : 'rotate(0deg)',
            transformOrigin: '0px 0px',
            transition: 'transform 0.35s ease',
          }}
        >
          <rect x={0} y={-4} width={64} height={8} rx={3} fill="#ef4444" stroke="#f8fafc" strokeWidth={1} />
        </g>
      </g>

      {/* Moving / Interactive Parcel Box */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(parcelInZone ? 110 : 24)}
        transform={`translate(${boxX}, ${diverterActive && parcelInZone ? 164 : 108})`}
        style={{ transition: 'transform 0.4s ease' }}
      >
        <rect x={0} y={0} width={38} height={32} rx={3} fill="#d97706" stroke="#fbbf24" />
        <line x1={0} y1={14} x2={38} y2={14} stroke="#92400e" strokeWidth={2} />
      </g>

      <StatusTower x={386} y={18} red={red} yellow={yellow} green={green} />
      <text x={24} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={24} y={48} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        PROXIMITY: {sensor.powered ? `${distCm} cm` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const AirQualityTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  yellow,
  green,
  actuator,
  sensor,
  isRunning,
  lifecycle,
  animTime,
}) => {
  const aqi = sensor.present && sensor.powered ? Math.max(0, Math.min(250, sensor.value)) : 40;
  const scrubberSpin = isRunning && actuator.active && actuator.wired;
  const fanAngle = scrubberSpin ? (animTime * 420) % 360 : 0;
  const particleCount = Math.min(22, Math.floor(aqi / 10));

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Atmospheric Smog Haze */}
      <rect
        width="460"
        height="305"
        rx={8}
        fill={aqi >= logic.thresholdValue ? '#78716c' : '#94a3b8'}
        opacity={Math.min(0.45, (aqi / 250) * 0.42)}
      />

      {/* Park Trees */}
      {[72, 134, 386].map((tx) => (
        <g key={tx} transform={`translate(${tx}, 244)`}>
          <rect x={-4} y={-24} width={8} height={24} fill="#78350f" />
          <circle cx={0} cy={-38} r={20} fill={aqi >= logic.thresholdValue ? '#65a30d' : '#16a34a'} />
        </g>
      ))}
      <rect x={0} y={244} width={460} height={61} fill="#1f2937" />

      {/* Air Scrubber Station */}
      <rect x={166} y={118} width={128} height={126} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      <g transform="translate(230, 174)">
        <circle r={34} fill="#0b1120" stroke="#64748b" strokeWidth={2} />
        <g transform={`rotate(${fanAngle})`}>
          <rect x={-4} y={-26} width={8} height={52} rx={3} fill={scrubberSpin ? '#38bdf8' : '#64748b'} />
          <rect x={-26} y={-4} width={52} height={8} rx={3} fill={scrubberSpin ? '#38bdf8' : '#64748b'} />
        </g>
        <circle r={7} fill="#cbd5e1" />
      </g>

      {/* Drifting Particulate Particles */}
      {Array.from({ length: particleCount }).map((_, idx) => {
        const px = ((idx * 53 + animTime * (scrubberSpin ? 46 : 22)) % 420) + 20;
        const py = 54 + ((idx * 31) % 176);
        return (
          <circle
            key={idx}
            cx={px}
            cy={py}
            r={2.8}
            fill={aqi >= logic.thresholdValue ? '#fbbf24' : '#cbd5e1'}
            opacity={0.65}
          />
        );
      })}

      <StatusTower x={386} y={18} red={red} yellow={yellow} green={green} />
      <text x={22} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={22} y={48} fill="#cbd5e1" fontSize={9.5} fontFamily="JetBrains Mono">
        PM2.5 / AQI: {sensor.powered ? `${aqi} AQI` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const FloodWarningTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  yellow,
  green,
  actuator,
  sensor,
  isRunning,
  lifecycle,
  animTime,
}) => {
  const level = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 25;
  const pumping = isRunning && actuator.active && actuator.wired;
  const waterH = (level / 100) * 168;
  const waveShift = isRunning ? Math.sin(animTime * 4) * 3.5 : 0;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Canal Walls */}
      <rect x={28} y={76} width={36} height={200} fill="#334155" />
      <rect x={320} y={76} width={36} height={200} fill="#334155" />
      <rect x={64} y={84} width={256} height={192} fill="#0b1120" stroke="#475569" />

      {/* Threshold Warning Line */}
      <line
        x1={64}
        y1={276 - (logic.thresholdValue / 100) * 168}
        x2={320}
        y2={276 - (logic.thresholdValue / 100) * 168}
        stroke="#fbbf24"
        strokeDasharray="6 4"
        strokeWidth={1.5}
      />

      {/* Animated Canal Water Level */}
      <rect
        x={65}
        y={276 - waterH + waveShift}
        width={254}
        height={Math.max(4, waterH - waveShift)}
        fill={level >= logic.thresholdValue ? '#ef4444' : '#0284c7'}
        opacity={0.75}
      />

      {/* Drainage Pump Discharge Pipe */}
      <rect x={356} y={178} width={64} height={14} rx={3} fill="#64748b" />
      {pumping && (
        <g>
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={424 + ((animTime * 45 + i * 10) % 24)}
              cy={185 + ((animTime * 55 + i * 14) % 58)}
              r={4}
              fill="#38bdf8"
            />
          ))}
        </g>
      )}

      {/* Rain Streaks when Rising / Critical */}
      {isRunning && level >= logic.thresholdValue * 0.65 && (
        <g opacity={0.45}>
          {[90, 140, 190, 240, 290].map((rx, idx) => (
            <line
              key={rx}
              x1={rx}
              y1={40 + ((animTime * 90 + idx * 24) % 120)}
              x2={rx - 6}
              y2={54 + ((animTime * 90 + idx * 24) % 120)}
              stroke="#7dd3fc"
              strokeWidth={1.5}
            />
          ))}
        </g>
      )}

      <StatusTower x={386} y={18} red={red} yellow={yellow} green={green} />
      <text x={22} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={22} y={48} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        CANAL LEVEL: {sensor.powered ? `${level}%` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const SmartWasteBinTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  yellow,
  green,
  actuator,
  sensor,
  isRunning,
  lifecycle,
  animTime,
}) => {
  const fill = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 35;
  const full = isRunning && (red.lit || (actuator.active && actuator.wired) || fill >= logic.thresholdValue);
  const truckX = full ? 286 + Math.sin(animTime * 2) * 8 : 470;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      <rect x={0} y={248} width={460} height={57} fill="#1f2937" />

      {/* Street Smart Bin Cutaway */}
      <rect x={92} y={96} width={114} height={152} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      <rect x={82} y={82} width={134} height={16} rx={4} fill="#334155" />
      <rect
        x={98}
        y={242 - (fill / 100) * 140}
        width={102}
        height={(fill / 100) * 140}
        rx={4}
        fill={fill >= logic.thresholdValue ? '#ef4444' : fill >= logic.thresholdValue * 0.6 ? '#f59e0b' : '#22c55e'}
        opacity={0.82}
      />

      {/* Ultrasonic Lid Sensor Cone */}
      {sensor.powered && isRunning && (
        <polygon points="149,98 124,136 174,136" fill="#38bdf8" opacity={0.22} />
      )}

      {/* Dispatch Radio Waves when Full */}
      {actuator.active && actuator.wired && isRunning && (
        <g transform="translate(149, 70)">
          <circle
            r={12 + ((animTime * 24) % 18)}
            fill="none"
            stroke="#ef4444"
            strokeWidth={1.8}
            opacity={0.75}
          />
        </g>
      )}

      {/* Municipal Collection Truck arriving when Full */}
      <g
        transform={`translate(${truckX}, 196)`}
        style={{ transition: 'transform 0.7s ease' }}
      >
        <SedanCar x={0} y={10} color="#34d399" roofColor="#059669" braking={full} headlightsOn={isRunning} />
      </g>

      <StatusTower x={386} y={18} red={red} yellow={yellow} green={green} />
      <text x={22} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={22} y={48} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        FILL LEVEL: {sensor.powered ? `${fill}%` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};
