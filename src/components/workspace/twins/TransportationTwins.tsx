import React from 'react';
import {
  FaultOverlayBanner,
  PersonCharacter,
  SedanCar,
  StatusTower,
  TwinSceneProps,
} from './twinPrimitives';

export const TrafficLightTwin: React.FC<TwinSceneProps> = ({
  logic,
  snapshot,
  red,
  yellow,
  green,
  actuator,
  isRunning,
  lifecycle,
  animTime,
  onPulseButton,
}) => {
  const isCrosswalkMode = logic.twinScene === 'smart-crosswalk';
  const walkActive =
    isRunning && red.lit && snapshot.trafficInfo.pedestrianWalk && logic.pedestrianEnabled;
  const carsMoving = isRunning && green.lit && !red.lit;
  const carsCaution = isRunning && yellow.lit && !red.lit;

  // Smooth continuous road loop when green; creep to stop line when yellow; stop behind crosswalk when red
  const car1X = carsMoving
    ? ((animTime * 95) % 520) - 95
    : carsCaution
      ? 110
      : 88;
  const car2X = carsMoving
    ? 460 - ((animTime * 75 + 160) % 540)
    : carsCaution
      ? 305
      : 326;

  // Pedestrian walks across crosswalk during WALK phase, otherwise waits on curb
  const pedY = walkActive
    ? 196 + Math.min(92, ((animTime * 28) % 95))
    : 196;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <defs>
        <linearGradient id="citySky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      <rect width="460" height="305" fill="url(#citySky)" rx={8} />

      {/* City Skyline */}
      <rect x={16} y={92} width={52} height={106} fill="#162238" />
      <rect x={76} y={74} width={44} height={124} fill="#1b2942" />
      <rect x={330} y={80} width={56} height={118} fill="#162238" />
      <rect x={394} y={100} width={50} height={98} fill="#1b2942" />
      <rect x={28} y={108} width={8} height={10} fill="#fbbf24" opacity={0.35} />
      <rect x={88} y={90} width={8} height={10} fill="#38bdf8" opacity={0.3} />
      <rect x={342} y={98} width={10} height={10} fill="#fbbf24" opacity={0.28} />

      {/* Sidewalk & 2-Lane Road */}
      <rect x={0} y={196} width={460} height={12} fill="#475569" />
      <rect x={0} y={208} width={460} height={97} fill="#1f2937" />
      {/* Stop bars */}
      <rect x={198} y={210} width={4} height={44} fill="#e2e8f0" opacity={0.75} />
      <rect x={284} y={258} width={4} height={44} fill="#e2e8f0" opacity={0.75} />
      {/* Center line */}
      <line
        x1={0}
        y1={256}
        x2={460}
        y2={256}
        stroke="#fbbf24"
        strokeWidth={2}
        strokeDasharray="16 12"
        opacity={0.75}
      />
      {/* Crosswalk Stripes */}
      {[214, 228, 242, 260, 274, 288].map((cy) => (
        <rect key={cy} x={218} y={cy} width={48} height={8} fill="#e2e8f0" opacity={0.9} />
      ))}

      {/* Clickable Crosswalk Signal Pole */}
      <g
        className={onPulseButton ? 'cursor-pointer' : ''}
        onPointerDown={() => onPulseButton?.(true)}
        onPointerUp={() => onPulseButton?.(false)}
        onPointerLeave={() => onPulseButton?.(false)}
      >
        <rect x={174} y={132} width={6} height={66} fill="#64748b" />
        <rect x={156} y={106} width={42} height={28} rx={4} fill="#0f172a" stroke="#475569" />
        <text
          x={177}
          y={124}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fontFamily="JetBrains Mono"
          fill={
            walkActive
              ? '#34d399'
              : snapshot.trafficInfo.pedestrianQueued
                ? '#fbbf24'
                : '#ef4444'
          }
        >
          {walkActive ? 'WALK' : snapshot.trafficInfo.pedestrianQueued ? 'WAIT' : 'STOP'}
        </text>
        {/* Tactile button box on pole */}
        <circle cx={177} cy={166} r={5} fill="#fbbf24" stroke="#0f172a" strokeWidth={1.5} />
      </g>

      {/* Audio Beacon concentric soundwaves for Smart Crosswalk */}
      {isCrosswalkMode && actuator.present && (
        <g transform="translate(177, 94)">
          <circle r={4} fill={actuator.active && isRunning ? '#38bdf8' : '#475569'} />
          {actuator.active && isRunning && (
            <>
              <circle
                r={9 + ((animTime * 18) % 10)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.5}
                opacity={0.85 - (((animTime * 18) % 10) / 12)}
              />
              <circle
                r={15 + ((animTime * 18) % 10)}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1}
                opacity={0.5}
              />
            </>
          )}
        </g>
      )}

      {/* Traffic Light Mast & Housing */}
      <rect x={310} y={54} width={9} height={144} fill="#475569" />
      <rect
        x={284}
        y={38}
        width={62}
        height={118}
        rx={10}
        fill="#0b0f19"
        stroke="#334155"
        strokeWidth={2}
      />
      {/* Red Lens */}
      {red.lit && <circle cx={315} cy={63} r={22} fill="#ef4444" opacity={red.dim ? 0.16 : 0.35} />}
      <circle
        cx={315}
        cy={63}
        r={14}
        fill={red.lit ? '#ef4444' : '#450a0a'}
        opacity={red.dim ? 0.55 : 1}
        stroke={red.fault ? '#f87171' : '#1e293b'}
        strokeWidth={2}
      />
      {/* Yellow Lens */}
      {yellow.lit && (
        <circle cx={315} cy={97} r={22} fill="#facc15" opacity={yellow.dim ? 0.16 : 0.35} />
      )}
      <circle
        cx={315}
        cy={97}
        r={14}
        fill={yellow.lit ? '#facc15' : '#422006'}
        opacity={yellow.dim ? 0.55 : 1}
        stroke={yellow.fault ? '#f87171' : '#1e293b'}
        strokeWidth={2}
      />
      {/* Green Lens */}
      {green.lit && (
        <circle cx={315} cy={131} r={22} fill="#22c55e" opacity={green.dim ? 0.16 : 0.35} />
      )}
      <circle
        cx={315}
        cy={131}
        r={14}
        fill={green.lit ? '#22c55e' : '#052e16'}
        opacity={green.dim ? 0.55 : 1}
        stroke={green.fault ? '#f87171' : '#1e293b'}
        strokeWidth={2}
      />

      {/* Top Lane Car (driving left -> right) */}
      <SedanCar
        x={car1X}
        y={204}
        color="#38bdf8"
        roofColor="#0284c7"
        braking={!carsMoving}
        headlightsOn={isRunning}
        scale={0.86}
      />

      {/* Bottom Lane Car (driving right -> left, flipped) */}
      <g transform={`translate(${car2X + 80}, 256) scale(-0.84, 0.84)`}>
        <SedanCar
          x={0}
          y={0}
          color="#a78bfa"
          roofColor="#6d28d9"
          braking={!carsMoving}
          headlightsOn={isRunning}
        />
      </g>

      {/* Pedestrian waiting or crossing */}
      <PersonCharacter
        x={242}
        y={pedY}
        walking={walkActive}
        animTime={animTime}
        shirtColor={walkActive ? '#34d399' : '#f59e0b'}
        scale={0.82}
      />

      {/* HUD Header */}
      <rect x={14} y={14} width={226} height={46} rx={6} fill="#0f172a" opacity={0.9} stroke="#334155" />
      <text x={24} y={30} fill="#94a3b8" fontSize={9} fontFamily="JetBrains Mono">
        {isCrosswalkMode ? 'INTELLIGENT CROSSWALK TWIN' : 'INTERSECTION TRAFFIC TWIN'}
      </text>
      <text x={24} y={48} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>

      <FaultOverlayBanner
        visible={lifecycle.stage === 'fault'}
        title={lifecycle.stageDetail}
      />
    </svg>
  );
};

export const SmartParkingTwin: React.FC<TwinSceneProps> = ({
  logic,
  red,
  green,
  sensor,
  isRunning,
  lifecycle,
  animTime,
  onTriggerSensorValue,
}) => {
  const distCm = sensor.present && sensor.powered ? Math.max(15, Math.min(180, sensor.value)) : 155;
  const occupied = sensor.powered && distCm <= logic.thresholdValue;
  const carX = 274 - distCm * 1.15;
  const pulseR = 14 + ((animTime * 28) % 24);

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Garage Ceiling & Pillars */}
      <rect x={0} y={0} width={460} height={38} fill="#1e293b" />
      <rect x={18} y={38} width={16} height={212} fill="#334155" />
      <rect x={426} y={38} width={16} height={212} fill="#334155" />
      {/* Concrete Bay Floor */}
      <rect x={0} y={240} width={460} height={65} fill="#1f2937" />
      <rect x={0} y={232} width={460} height={10} fill="#475569" />

      {/* Bay Divider & Bay 1 Sign */}
      <rect x={120} y={64} width={220} height={168} rx={4} fill="#111827" stroke="#334155" strokeDasharray="6 4" />
      <text x={230} y={84} textAnchor="middle" fill="#64748b" fontSize={10} fontFamily="JetBrains Mono">
        BAY A-01 (SENSOR ZONE ≤ {logic.thresholdValue} cm)
      </text>

      {/* Overhead LED Bay Indicator */}
      <rect x={190} y={36} width={80} height={30} rx={6} fill="#0b1120" stroke="#475569" />
      <circle cx={214} cy={51} r={8.5} fill={red.lit ? '#ef4444' : '#450a0a'} />
      <circle cx={246} cy={51} r={8.5} fill={green.lit ? '#22c55e' : '#052e16'} />

      {/* Wall Ultrasonic Sensor + Live Radar Arcs */}
      <rect x={374} y={182} width={14} height={34} rx={3} fill="#1d4ed8" />
      {sensor.powered && isRunning && (
        <g>
          <path
            d={`M ${370} 199 Q ${370 - pulseR} ${199 - pulseR * 0.6} ${370 - pulseR} 199 Q ${370 - pulseR} ${199 + pulseR * 0.6} ${370} 199`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.6}
            opacity={0.75}
          />
          <text x={365} y={170} textAnchor="end" fill="#38bdf8" fontSize={10} fontFamily="JetBrains Mono">
            {(distCm / 100).toFixed(2)} m ({distCm} cm)
          </text>
        </g>
      )}
      {!sensor.powered && isRunning && (
        <text x={365} y={170} textAnchor="end" fill="#f87171" fontSize={9.5} fontFamily="JetBrains Mono">
          SENSOR OFFLINE
        </text>
      )}

      {/* Clickable Parking Vehicle */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(occupied ? 150 : 35)}
      >
        <SedanCar
          x={carX}
          y={192}
          color={occupied ? '#fb923c' : '#cbd5e1'}
          roofColor={occupied ? '#c2410c' : '#94a3b8'}
          braking={occupied}
          headlightsOn={isRunning && !occupied}
        />
      </g>

      {/* HUD */}
      <rect x={44} y={48} width={136} height={44} rx={6} fill="#1e293b" stroke="#334155" />
      <text x={54} y={64} fill="#94a3b8" fontSize={9} fontFamily="JetBrains Mono">
        BAY STATUS
      </text>
      <text x={54} y={82} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {!isRunning ? 'Offline' : red.lit ? 'OCCUPIED' : green.lit ? 'AVAILABLE' : 'Fault / Dark'}
      </text>

      <FaultOverlayBanner
        visible={lifecycle.stage === 'fault'}
        title={lifecycle.stageDetail}
      />
    </svg>
  );
};

export const VehicleGateTwin: React.FC<TwinSceneProps> = ({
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
  onPulseButton,
}) => {
  const distCm = sensor.present && sensor.powered ? Math.max(15, Math.min(180, sensor.value)) : 155;
  const carApproaching = distCm <= logic.thresholdValue;
  const gateRaised = isRunning && actuator.active && actuator.wired;
  const carX = 215 - distCm * 1.05;

  return (
    <svg viewBox="0 0 460 305" className="h-full w-full">
      <rect width="460" height="305" fill="#0f172a" rx={8} />
      {/* Toll Canopy */}
      <rect x={210} y={24} width={220} height={26} rx={4} fill="#1e293b" stroke="#334155" />
      <rect x={368} y={50} width={54} height={154} fill="#1e293b" stroke="#475569" />
      <rect x={378} y={70} width={34} height={42} rx={3} fill="#0ea5e9" opacity={0.28} />
      <text x={395} y={136} textAnchor="middle" fill="#94a3b8" fontSize={9} fontFamily="JetBrains Mono">
        TOLL
      </text>

      {/* Roadway */}
      <rect x={0} y={204} width={460} height={101} fill="#1f2937" />
      <rect x={0} y={196} width={460} height={10} fill="#475569" />

      {/* Gantry Red/Green Lights */}
      <rect x={236} y={54} width={64} height={28} rx={5} fill="#0b1120" stroke="#475569" />
      <circle cx={254} cy={68} r={8} fill={red.lit ? '#ef4444' : '#450a0a'} />
      <circle cx={282} cy={68} r={8} fill={green.lit ? '#22c55e' : '#052e16'} />

      {/* Approach Ultrasonic Wave */}
      {sensor.powered && isRunning && (
        <path
          d={`M 252 178 Q ${238 - ((animTime * 20) % 14)} 192 252 206`}
          fill="none"
          stroke={carApproaching ? '#22c55e' : '#38bdf8'}
          strokeWidth={1.8}
          opacity={0.75}
        />
      )}

      {/* Servo Barrier Pedestal & Arm */}
      <g
        transform="translate(264, 178)"
        className={onPulseButton ? 'cursor-pointer' : ''}
        onPointerDown={() => onPulseButton?.(true)}
        onPointerUp={() => onPulseButton?.(false)}
        onPointerLeave={() => onPulseButton?.(false)}
      >
        <rect x={-14} y={-8} width={28} height={34} rx={4} fill="#f59e0b" />
        <g
          style={{
            transform: gateRaised ? 'rotate(-76deg)' : 'rotate(0deg)',
            transformOrigin: '0px 0px',
            transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <rect x={0} y={-5} width={116} height={9} rx={3} fill="#ef4444" stroke="#f8fafc" strokeWidth={1} />
          <rect x={26} y={-4} width={16} height={7} fill="#f8fafc" />
          <rect x={68} y={-4} width={16} height={7} fill="#f8fafc" />
        </g>
      </g>

      {!actuator.wired && isRunning && (
        <text x={264} y={156} textAnchor="middle" fill="#f87171" fontSize={9.5} fontFamily="JetBrains Mono">
          SERVO UNWIRED
        </text>
      )}

      {/* Approaching Vehicle */}
      <g
        className={onTriggerSensorValue ? 'cursor-pointer' : ''}
        onClick={() => onTriggerSensorValue?.(carApproaching ? 155 : 35)}
      >
        <SedanCar
          x={carX}
          y={162}
          color="#38bdf8"
          roofColor="#0284c7"
          braking={!gateRaised}
          headlightsOn={isRunning}
        />
      </g>

      <StatusTower x={16} y={16} red={red} yellow={yellow} green={green} />
      <text x={80} y={32} fill="#f8fafc" fontSize={12} fontWeight={700}>
        {lifecycle.stageTitle}
      </text>

      <FaultOverlayBanner
        visible={lifecycle.stage === 'fault'}
        title={lifecycle.stageDetail}
      />
    </svg>
  );
};
