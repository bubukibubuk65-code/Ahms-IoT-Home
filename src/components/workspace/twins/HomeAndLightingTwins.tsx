import React from 'react';
import {
  FaultOverlayBanner,
  PersonCharacter,
  SedanCar,
  StatusTower,
  TwinSceneProps,
} from './twinPrimitives';

export const AutoDoorTwin: React.FC<TwinSceneProps> = ({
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
  const motionPct = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 10;
  const detected = sensor.powered && motionPct >= logic.thresholdValue;
  const doorsOpen = isRunning && actuator.active && actuator.wired;
  const personX = 58 + (motionPct / 100) * 126;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Building Facade */}
      <rect x={28} y={34} width={404} height={224} rx={6} fill="#1e293b" stroke="#334155" />
      {/* Interior Foyer visible when doors open */}
      <rect x={144} y={84} width={172} height={154} fill={doorsOpen ? '#fef3c7' : '#0b1120'} opacity={doorsOpen ? 0.22 : 1} stroke="#475569" />
      {doorsOpen && (
        <rect x={178} y={136} width={104} height={102} fill="#fbbf24" opacity={0.12} />
      )}

      {/* PIR Motion Sensor Dome above Door */}
      <rect x={212} y={66} width={36} height={14} rx={4} fill="#334155" />
      {sensor.powered && isRunning && (
        <polygon
          points="230,80 140,238 320,238"
          fill={detected ? '#22c55e' : '#38bdf8'}
          opacity={detected ? 0.16 : 0.06}
        />
      )}

      {/* Sliding Glass Door Panels */}
      <rect
        x={146}
        y={86}
        width={83}
        height={150}
        fill="#38bdf8"
        opacity={0.48}
        stroke="#bae6fd"
        strokeWidth={1}
        style={{
          transform: doorsOpen ? 'translateX(-68px)' : 'translateX(0px)',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <rect
        x={231}
        y={86}
        width={83}
        height={150}
        fill="#38bdf8"
        opacity={0.48}
        stroke="#bae6fd"
        strokeWidth={1}
        style={{
          transform: doorsOpen ? 'translateX(68px)' : 'translateX(0px)',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Sidewalk & Floor */}
      <rect x={28} y={238} width={404} height={20} fill="#334155" />

      {/* Animated Resident */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(detected ? 10 : 85)}
      >
        <PersonCharacter
          x={personX}
          y={232}
          walking={isRunning && detected}
          animTime={animTime}
          shirtColor={detected ? '#34d399' : '#38bdf8'}
        />
      </g>

      {!actuator.wired && isRunning && detected && (
        <text x={230} y={164} textAnchor="middle" fill="#f87171" fontSize={10} fontFamily="JetBrains Mono">
          DOOR ACTUATOR UNWIRED
        </text>
      )}

      <StatusTower x={364} y={48} red={red} yellow={yellow} green={green} />
      <text x={44} y={58} fill="#f8fafc" fontSize={12.5} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={44} y={73} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        PIR MOTION: {sensor.powered ? `${motionPct}%` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const SecurityAlarmTwin: React.FC<TwinSceneProps> = ({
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
  onTriggerSensorValue,
}) => {
  const pirVal = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 10;
  const breached = isRunning && (red.lit || (actuator.active && actuator.wired) || (sensor.powered && pirVal >= logic.thresholdValue) || buttonPressed);
  const sirenActive = isRunning && actuator.active && actuator.wired;
  const intruderX = 56 + (pirVal / 100) * 140;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#090d16" rx={8} />
      {/* Home Living Room & Night Window */}
      <rect x={28} y={36} width={404} height={224} rx={6} fill="#161f30" stroke="#334155" />
      <rect x={28} y={240} width={404} height={20} fill="#334155" />

      {/* Night Window */}
      <rect x={64} y={84} width={110} height={96} rx={4} fill="#0b1120" stroke="#475569" strokeWidth={2} />
      <line x1={119} y1={84} x2={119} y2={180} stroke="#475569" strokeWidth={2} />
      <line x1={64} y1={132} x2={174} y2={132} stroke="#475569" strokeWidth={2} />
      {/* Laser / PIR Guard Cone */}
      {sensor.powered && isRunning && (
        <polygon
          points="296,74 114,240 282,240"
          fill={breached ? '#ef4444' : '#22c55e'}
          opacity={breached ? 0.18 : 0.08}
        />
      )}

      {/* Siren & Strobe Dome */}
      <g transform="translate(310, 126)">
        {sirenActive && (
          <>
            <circle
              r={26 + ((animTime * 36) % 28)}
              fill="none"
              stroke="#ef4444"
              strokeWidth={2}
              opacity={0.7}
            />
            <circle
              r={18 + ((animTime * 36 + 14) % 28)}
              fill="none"
              stroke="#fca5a5"
              strokeWidth={1.5}
              opacity={0.5}
            />
          </>
        )}
        <circle
          r={22}
          fill={red.lit ? '#ef4444' : '#450a0a'}
          stroke="#64748b"
          strokeWidth={2}
        />
        <text x={0} y={38} textAnchor="middle" fill="#cbd5e1" fontSize={9} fontFamily="JetBrains Mono">
          {sirenActive ? 'SIREN ON' : 'SIREN IDLE'}
        </text>
      </g>

      {/* Intruder / Person in Zone */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(pirVal >= logic.thresholdValue ? 10 : 85)}
      >
        <PersonCharacter
          x={intruderX}
          y={234}
          walking={isRunning && breached}
          animTime={animTime}
          shirtColor={breached ? '#ef4444' : '#64748b'}
        />
      </g>

      <StatusTower x={364} y={48} red={red} yellow={yellow} green={green} />
      <text x={44} y={58} fill={breached ? '#fca5a5' : '#f8fafc'} fontSize={12.5} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={44} y={73} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        ZONE PIR: {sensor.powered ? `${pirVal}%` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const ClimateFanTwin: React.FC<TwinSceneProps> = ({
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
  const temp = sensor.present && sensor.powered ? Math.max(0, Math.min(60, sensor.value)) : 22;
  const fanSpinning = isRunning && actuator.active && actuator.wired;
  const fanAngle = fanSpinning ? (animTime * (temp >= logic.thresholdValue + 8 ? 520 : 320)) % 360 : 0;
  const mercuryH = Math.max(10, Math.min(92, (temp / 50) * 92));

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Living Room Backdrop */}
      <rect x={28} y={36} width={404} height={224} rx={6} fill="#1e293b" stroke="#334155" />
      <rect x={28} y={240} width={404} height={20} fill="#334155" />

      {/* Warm tint overlay if room hot */}
      {temp >= logic.thresholdValue && sensor.powered && (
        <rect x={28} y={36} width={404} height={204} rx={6} fill="#ef4444" opacity={0.08} />
      )}

      {/* Room Sofa */}
      <rect x={140} y={204} width={136} height={36} rx={6} fill="#334155" />
      <rect x={136} y={194} width={20} height={46} rx={4} fill="#475569" />
      <rect x={260} y={194} width={20} height={46} rx={4} fill="#475569" />

      {/* Live Wall Thermometer */}
      <g transform="translate(76, 102)">
        <rect x={-12} y={0} width={24} height={116} rx={12} fill="#0b1120" stroke="#475569" strokeWidth={1.5} />
        <rect
          x={-4}
          y={100 - mercuryH}
          width={8}
          height={mercuryH + 6}
          rx={4}
          fill={temp >= logic.thresholdValue + 8 ? '#ef4444' : temp >= logic.thresholdValue ? '#f59e0b' : '#38bdf8'}
        />
        <circle
          cx={0}
          cy={102}
          r={8}
          fill={temp >= logic.thresholdValue + 8 ? '#ef4444' : temp >= logic.thresholdValue ? '#f59e0b' : '#38bdf8'}
        />
        <text x={0} y={132} textAnchor="middle" fill="#f8fafc" fontSize={11} fontWeight={700} fontFamily="JetBrains Mono">
          {sensor.powered ? `${temp}°C` : '--°C'}
        </text>
      </g>

      {/* HVAC Wall Fan */}
      <g transform="translate(278, 128)">
        <circle r={44} fill="#0b1120" stroke="#475569" strokeWidth={3} />
        <g transform={`rotate(${fanAngle})`}>
          <rect x={-6} y={-34} width={12} height={68} rx={5} fill={fanSpinning ? '#38bdf8' : '#64748b'} />
          <rect x={-34} y={-6} width={68} height={12} rx={5} fill={fanSpinning ? '#38bdf8' : '#64748b'} />
        </g>
        <circle r={9} fill="#cbd5e1" />
        {/* Animated Cool Airflow Ribbons */}
        {fanSpinning && (
          <g transform="translate(-85, 0)">
            {[ -14, 0, 14 ].map((ry, idx) => (
              <line
                key={idx}
                x1={-10 - ((animTime * 50 + idx * 14) % 24)}
                y1={ry}
                x2={18 - ((animTime * 50 + idx * 14) % 24)}
                y2={ry}
                stroke="#38bdf8"
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.7}
              />
            ))}
          </g>
        )}
      </g>

      <StatusTower x={364} y={48} red={red} yellow={yellow} green={green} />
      <text x={44} y={58} fill="#f8fafc" fontSize={12.5} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={44} y={73} fill="#94a3b8" fontSize={9.5} fontFamily="JetBrains Mono">
        SETPOINT: {logic.thresholdValue}°C
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const MotionLightingTwin: React.FC<TwinSceneProps> = ({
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
  const pirVal = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 10;
  const lightsOn = isRunning && actuator.active && actuator.wired;
  const personPresent = sensor.powered && pirVal >= logic.thresholdValue;
  const walkX = 64 + (pirVal / 100) * 280;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#090d16" rx={8} />
      <rect x={28} y={36} width={404} height={224} rx={6} fill={lightsOn ? '#1e293b' : '#0f172a'} stroke="#334155" />
      <rect x={28} y={240} width={404} height={20} fill="#334155" />

      {/* Corridor Doors */}
      <rect x={76} y={136} width={52} height={104} fill="#111827" stroke="#334155" />
      <rect x={332} y={136} width={52} height={104} fill="#111827" stroke="#334155" />

      {/* Two Ceiling Relay Fixtures */}
      {[155, 305].map((lx) => (
        <g key={lx}>
          {lightsOn && <polygon points={`${lx},76 ${lx - 72},240 ${lx + 72},240`} fill="#fde047" opacity={0.18} />}
          <rect x={lx - 22} y={58} width={44} height={10} rx={3} fill="#475569" />
          <circle cx={lx} cy={72} r={9} fill={lightsOn ? '#facc15' : '#334155'} />
        </g>
      ))}

      {/* Hallway Pedestrian */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(personPresent ? 10 : 85)}
      >
        <PersonCharacter
          x={walkX}
          y={234}
          walking={isRunning && personPresent}
          animTime={animTime}
          shirtColor={lightsOn ? '#fde047' : '#64748b'}
        />
      </g>

      <StatusTower x={364} y={48} red={red} yellow={yellow} green={green} />
      <text x={44} y={58} fill="#f8fafc" fontSize={12.5} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};

export const AdaptiveStreetlightTwin: React.FC<TwinSceneProps> = ({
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
  const lux = sensor.present && sensor.powered ? Math.max(0, Math.min(100, sensor.value)) : 65;
  const isNight = lux <= logic.thresholdValue;
  const lampOn = isRunning && actuator.active && actuator.wired;
  const carX = isRunning ? ((animTime * 80) % 520) - 90 : 75;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill={isNight ? '#090f1d' : '#1e3a5f'} rx={8} />

      {/* Sun or Moon & Stars */}
      {isNight ? (
        <g>
          <circle cx={82} cy={62} r={16} fill="#e2e8f0" />
          <circle cx={88} cy={58} r={14} fill="#090f1d" />
          {[140, 210, 320, 390].map((sx, idx) => (
            <circle key={idx} cx={sx} cy={46 + (idx % 2) * 22} r={1.8} fill="#f8fafc" opacity={0.75} />
          ))}
        </g>
      ) : (
        <g>
          <circle cx={82} cy={62} r={20} fill="#fde047" />
          <circle cx={82} cy={62} r={30} fill="#fde047" opacity={0.18} />
        </g>
      )}

      {/* Roadway */}
      <rect x={0} y={208} width={460} height={10} fill="#475569" />
      <rect x={0} y={218} width={460} height={87} fill="#1f2937" />

      {/* Streetlight Mast & Volumetric Beam */}
      <rect x={286} y={76} width={8} height={134} fill="#64748b" />
      <path d="M 286 76 L 236 76 L 236 86 L 286 86 Z" fill="#64748b" />
      {lampOn && <polygon points="244,88 140,218 348,218" fill="#fde047" opacity={0.22} />}
      <ellipse cx={244} cy={88} rx={14} ry={6} fill={lampOn ? '#facc15' : '#334155'} />

      {/* Passing Car */}
      <SedanCar
        x={carX}
        y={224}
        color="#38bdf8"
        roofColor="#0284c7"
        headlightsOn={isRunning && isNight}
        scale={0.86}
      />

      <StatusTower x={386} y={16} red={red} yellow={yellow} green={green} />
      <text x={18} y={26} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>
      <text x={18} y={41} fill="#cbd5e1" fontSize={9.5} fontFamily="JetBrains Mono">
        AMBIENT LIGHT: {sensor.powered ? `${lux} lx` : 'OFFLINE'}
      </text>

      <FaultOverlayBanner visible={lifecycle.stage === 'fault'} title={lifecycle.stageDetail} />
    </svg>
  );
};
