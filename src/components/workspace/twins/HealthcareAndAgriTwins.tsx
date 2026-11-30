import React from 'react';
import {
  FaultOverlayBanner,
  PersonCharacter,
  StatusTower,
  TwinSceneProps,
} from './twinPrimitives';

export const ColdChainTwin: React.FC<TwinSceneProps> = ({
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
  const temp = sensor.present && sensor.powered ? sensor.value : 5;
  const breach = isRunning && (red.lit || (actuator.active && actuator.wired));
  const warning = isRunning && yellow.lit && !breach;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Pharmacy Floor & Wall */}
      <rect x={24} y={32} width={412} height={232} rx={6} fill="#162238" stroke="#334155" />
      <rect x={24} y={244} width={412} height={20} fill="#334155" />

      {/* Medical Vaccine Refrigerator */}
      <rect x={68} y={64} width={156} height={180} rx={8} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
      <rect
        x={80}
        y={78}
        width={132}
        height={136}
        rx={4}
        fill={breach ? '#450a0a' : warning ? '#422006' : '#082f49'}
        stroke="#38bdf8"
        strokeWidth={1.5}
      />
      {/* Shelves & Vaccine Vials */}
      {[116, 156, 194].map((sy) => (
        <g key={sy}>
          <line x1={84} y1={sy} x2={208} y2={sy} stroke="#64748b" strokeWidth={2} />
          {[96, 114, 132, 150, 168, 186].map((vx) => (
            <rect key={vx} x={vx} y={sy - 16} width={8} height={15} rx={2} fill="#38bdf8" opacity={0.85} />
          ))}
        </g>
      ))}
      {/* Rising Heat Shimmer when temperature exceeds threshold */}
      {breach && (
        <g>
          {[104, 146, 184].map((hx, idx) => (
            <path
              key={hx}
              d={`M ${hx} ${188 - ((animTime * 24 + idx * 18) % 80)} q 5 -8 0 -16 t 0 -16`}
              fill="none"
              stroke="#f87171"
              strokeWidth={2}
              opacity={0.7}
            />
          ))}
        </g>
      )}

      {/* Pharmacy Digital Readout + Breach Siren */}
      <rect x={248} y={76} width={160} height={82} rx={6} fill="#0b1120" stroke="#334155" />
      <text x={328} y={98} textAnchor="middle" fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        CHAMBER TEMP (SAFE 2–{logic.thresholdValue}°C)
      </text>
      <text
        x={328}
        y={134}
        textAnchor="middle"
        fill={breach ? '#ef4444' : warning ? '#facc15' : '#34d399'}
        fontSize={28}
        fontWeight={700}
        fontFamily="JetBrains Mono"
      >
        {sensor.powered ? `${temp}°C` : '--°C'}
      </text>

      {/* Siren Rings when Breach Alarm active */}
      <g transform="translate(328, 200)">
        {actuator.active && actuator.wired && isRunning && (
          <circle
            r={16 + ((animTime * 28) % 18)}
            fill="none"
            stroke="#ef4444"
            strokeWidth={2}
            opacity={0.75}
          />
        )}
        <circle r={12} fill={red.lit ? '#ef4444' : '#334155'} />
        <text x={0} y={28} textAnchor="middle" fill="#94a3b8" fontSize={9} fontFamily="JetBrains Mono">
          {actuator.active && isRunning ? 'SIREN ACTIVE' : 'ALARM STANDBY'}
        </text>
      </g>

      <StatusTower x={364} y={40} red={red} yellow={yellow} green={green} />
      <text x={40} y={52} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const PatientCallTwin: React.FC<TwinSceneProps> = ({
  red,
  yellow,
  green,
  actuator,
  buttonPressed,
  isRunning,
  lifecycle,
  animTime,
  onPulseButton,
}) => {
  const callActive = isRunning && (red.lit || (actuator.active && actuator.wired) || buttonPressed);
  const nurseX = callActive ? 255 + Math.sin(animTime * 4) * 18 : 386;

  // Animated ECG waveform
  const ecgShift = (animTime * 42) % 90;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      <rect x={24} y={32} width={412} height={232} rx={6} fill="#172033" stroke="#334155" />
      <rect x={24} y={244} width={412} height={20} fill="#334155" />

      {/* Hospital Bed & Patient */}
      <rect x={54} y={194} width={144} height={24} rx={4} fill="#cbd5e1" />
      <rect x={50} y={176} width={10} height={68} rx={2} fill="#64748b" />
      <rect x={192} y={186} width={8} height={58} rx={2} fill="#64748b" />
      {/* Pillow + Patient silhouette */}
      <rect x={62} y={182} width={28} height={12} rx={4} fill="#f8fafc" />
      <circle cx={78} cy={176} r={9} fill="#fde68a" />
      <rect x={90} y={180} width={92} height={16} rx={6} fill="#38bdf8" opacity={0.85} />

      {/* Bedside Vital Monitor with live ECG trace */}
      <rect x={54} y={84} width={116} height={68} rx={6} fill="#0b1120" stroke="#475569" />
      <text x={64} y={100} fill="#94a3b8" fontSize={8.5} fontFamily="JetBrains Mono">
        WARD ROOM 204 · ECG
      </text>
      <polyline
        points={`62,126 ${74 + ecgShift * 0.1},126 ${82},110 ${88},138 ${94},126 ${122},126 ${130},112 ${136},136 ${142},126 160,126`}
        fill="none"
        stroke={callActive ? '#ef4444' : '#34d399'}
        strokeWidth={2}
      />

      {/* Clickable Bedside Call Button */}
      <g
        transform="translate(216, 152)"
        className={onPulseButton ? 'cursor-pointer' : ''}
        onPointerDown={() => onPulseButton?.(true)}
        onPointerUp={() => onPulseButton?.(false)}
        onPointerLeave={() => onPulseButton?.(false)}
      >
        <rect x={-20} y={-14} width={40} height={28} rx={6} fill="#1e293b" stroke="#475569" />
        <circle cx={0} cy={0} r={8} fill={callActive ? '#ef4444' : '#f59e0b'} />
        <text x={0} y={24} textAnchor="middle" fill="#cbd5e1" fontSize={8.5} fontFamily="JetBrains Mono">
          CALL BTN
        </text>
      </g>

      {/* Corridor Nurse Beacon */}
      <g transform="translate(310, 82)">
        {actuator.active && actuator.wired && isRunning && (
          <circle
            r={16 + ((animTime * 26) % 18)}
            fill="none"
            stroke="#ef4444"
            strokeWidth={1.8}
            opacity={0.7}
          />
        )}
        <circle r={12} fill={red.lit ? '#ef4444' : green.lit ? '#22c55e' : '#334155'} />
      </g>

      {/* Nurse walking to room when call active */}
      <PersonCharacter
        x={nurseX}
        y={238}
        walking={callActive}
        animTime={animTime}
        shirtColor="#34d399"
      />

      <StatusTower x={364} y={40} red={red} yellow={yellow} green={green} />
      <text x={40} y={52} fill={callActive ? '#fca5a5' : '#f8fafc'} fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const AutoIrrigationTwin: React.FC<TwinSceneProps> = ({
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
  const moisture = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 50;
  const isDry = moisture < logic.thresholdValue;
  const pumping = isRunning && actuator.active && actuator.wired;
  const dropOffset = (animTime * 72) % 78;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Sun */}
      <circle cx={392} cy={62} r={22} fill="#fde047" opacity={0.9} />

      {/* Soil Bed changing hue by moisture */}
      <rect
        x={24}
        y={202}
        width={412}
        height={78}
        rx={6}
        fill={isDry ? '#78350f' : '#3b291a'}
        stroke="#475569"
      />

      {/* Crops responding to hydration */}
      {[102, 184, 266, 348].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 202)`}>
          <line x1={0} y1={0} x2={0} y2={isDry ? -34 : -48} stroke={isDry ? '#84cc16' : '#22c55e'} strokeWidth={4} />
          <ellipse cx={-12} cy={isDry ? -20 : -30} rx={12} ry={5.5} fill={isDry ? '#a3e635' : '#16a34a'} />
          <ellipse cx={12} cy={isDry ? -26 : -38} rx={12} ry={5.5} fill={isDry ? '#84cc16' : '#22c55e'} />
        </g>
      ))}

      {/* Overhead Drip Line + Pump Module */}
      <rect x={54} y={102} width={352} height={8} rx={3} fill="#64748b" />
      <g transform="translate(46, 106)">
        <circle r={18} fill="#1e293b" stroke="#38bdf8" strokeWidth={2} />
        <g transform={`rotate(${pumping ? (animTime * 360) % 360 : 0})`}>
          <rect x={-3} y={-11} width={6} height={22} rx={2} fill={pumping ? '#38bdf8' : '#64748b'} />
          <rect x={-11} y={-3} width={22} height={6} rx={2} fill={pumping ? '#38bdf8' : '#64748b'} />
        </g>
      </g>

      {/* Falling Animated Water Droplets when Pump ON */}
      {pumping &&
        [102, 184, 266, 348].map((dx, idx) => (
          <g key={dx}>
            <circle cx={dx} cy={116 + ((dropOffset + idx * 14) % 82)} r={3.8} fill="#38bdf8" />
            <circle cx={dx} cy={116 + ((dropOffset + idx * 14 + 40) % 82)} r={3.2} fill="#0ea5e9" />
          </g>
        ))}

      <StatusTower x={24} y={18} red={red} yellow={yellow} green={green} />
      <text x={88} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={88} y={48} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        SOIL MOISTURE: {sensor.powered ? `${moisture}%` : 'OFFLINE'} (TARGET {logic.thresholdValue}%)
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const GreenhouseVentTwin: React.FC<TwinSceneProps> = ({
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
  const temp = sensor.present && sensor.powered ? sensor.value : 24;
  const venting = isRunning && actuator.active && actuator.wired;
  const fanAngle = venting ? (animTime * 400) % 360 : 0;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />

      {/* Greenhouse Glass Frame */}
      <polygon points="48,124 230,48 412,124" fill="#1e293b" opacity={0.65} stroke="#64748b" strokeWidth={2} />
      <rect x={48} y={124} width={364} height={138} fill="#172536" opacity={0.7} stroke="#64748b" strokeWidth={2} />

      {/* Motorized Roof Louvers */}
      <g
        transform="translate(154, 78)"
        style={{
          transform: venting ? 'rotate(-28deg)' : 'rotate(0deg)',
          transformOrigin: '0px 0px',
          transition: 'transform 0.5s ease',
        }}
      >
        <rect x={0} y={-4} width={64} height={7} rx={2} fill={venting ? '#38bdf8' : '#94a3b8'} />
      </g>
      <g
        transform="translate(306, 78)"
        style={{
          transform: venting ? 'rotate(28deg)' : 'rotate(0deg)',
          transformOrigin: '0px 0px',
          transition: 'transform 0.5s ease',
        }}
      >
        <rect x={-64} y={-4} width={64} height={7} rx={2} fill={venting ? '#38bdf8' : '#94a3b8'} />
      </g>

      {/* Crops Inside */}
      <rect x={54} y={232} width={352} height={26} fill="#3f2e21" />
      {[104, 166, 228, 290, 352].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 232)`}>
          <line x1={0} y1={0} x2={0} y2={-40} stroke="#22c55e" strokeWidth={3.5} />
          <ellipse cx={-10} cy={-24} rx={10} ry={5} fill="#16a34a" />
          <ellipse cx={10} cy={-32} rx={10} ry={5} fill="#22c55e" />
        </g>
      ))}

      {/* Exhaust Vent Fan */}
      <g transform="translate(362, 168)">
        <circle r={28} fill="#0b1120" stroke="#475569" strokeWidth={2} />
        <g transform={`rotate(${fanAngle})`}>
          <rect x={-4} y={-21} width={8} height={42} rx={3} fill={venting ? '#38bdf8' : '#64748b'} />
          <rect x={-21} y={-4} width={42} height={8} rx={3} fill={venting ? '#38bdf8' : '#64748b'} />
        </g>
        <circle r={6} fill="#cbd5e1" />
      </g>

      {/* Rising Warm Air Plumes when venting */}
      {venting &&
        [185, 225, 265].map((px, idx) => (
          <path
            key={px}
            d={`M ${px} ${90 - ((animTime * 34 + idx * 14) % 45)} q 6 -8 0 -16`}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={2}
            opacity={0.75}
          />
        ))}

      <StatusTower x={20} y={18} red={red} yellow={yellow} green={green} />
      <text x={84} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={350} y={32} fill="#38bdf8" fontSize={11} fontWeight={700} fontFamily="JetBrains Mono">
        {sensor.powered ? `${temp}°C` : '--°C'} / {logic.thresholdValue}°C
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};
