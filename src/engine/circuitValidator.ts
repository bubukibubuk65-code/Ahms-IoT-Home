import { getComponentTerminals } from './componentCatalog';
import {
  CircuitComponent,
  DiagnosticIssue,
  LogicConfig,
  ValidationResult,
  Wire,
} from './types';

function terminalKey(componentId: string, terminalId: string): string {
  return `${componentId}::${terminalId}`;
}

class UnionFind {
  private parent = new Map<string, string>();

  add(x: string) {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
    }
  }

  find(x: string): string {
    this.add(x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }
}

interface NetGraphEdge {
  toNet: string;
  viaComponentId: string;
  viaType: 'resistor' | 'button';
  resistorOhms?: number;
}

export function validateCircuit(
  components: CircuitComponent[],
  wires: Wire[],
  logic: LogicConfig,
  pressedButtons: Set<string> = new Set()
): ValidationResult {
  const issues: DiagnosticIssue[] = [];
  const compMap = new Map<string, CircuitComponent>();
  components.forEach((c) => compMap.set(c.id, c));

  const arduinos = components.filter((c) => c.type === 'arduino-uno');
  const powerSupplies = components.filter((c) => c.type === 'power-supply');
  const hasArduino = arduinos.length > 0;
  const hasAnyPower = hasArduino || powerSupplies.length > 0;

  if (!hasAnyPower) {
    issues.push({
      id: 'missing-power',
      severity: 'error',
      title: 'No Microcontroller or Power Source',
      detail: 'Add an Arduino Uno (or 5V Power Terminal) to drive and power your circuit.',
    });
  } else if (!hasArduino) {
    issues.push({
      id: 'missing-arduino',
      severity: 'warning',
      title: 'No Arduino Uno Detected',
      detail:
        'Using static 5V supply only. Add an Arduino Uno to run programmable IoT logic and pin sequences.',
    });
  }

  // 1. Build conductive wire + breadboard nets (zero-impedance copper nets)
  const uf = new UnionFind();
  for (const comp of components) {
    const terms = getComponentTerminals(comp.type);
    const netGroups = new Map<string, string>();
    for (const term of terms) {
      const k = terminalKey(comp.id, term.id);
      uf.add(k);
      if (term.internalNetGroup) {
        const groupKey = `${comp.id}::${term.internalNetGroup}`;
        const existing = netGroups.get(groupKey);
        if (existing) {
          uf.union(existing, k);
        } else {
          netGroups.set(groupKey, k);
        }
      }
    }
  }

  for (const w of wires) {
    const a = terminalKey(w.fromComponentId, w.fromTerminalId);
    const b = terminalKey(w.toComponentId, w.toTerminalId);
    if (compMap.has(w.fromComponentId) && compMap.has(w.toComponentId)) {
      uf.union(a, b);
    }
  }

  // Map every copper net root -> set of power/signal/ground sources directly attached
  const netSources = new Map<string, Set<string>>();
  const netGrounds = new Set<string>();
  const netFiveVolts = new Set<string>();

  const registerNetSource = (netRoot: string, sourceTag: string) => {
    if (!netSources.has(netRoot)) netSources.set(netRoot, new Set());
    netSources.get(netRoot)!.add(sourceTag);
  };

  for (const comp of components) {
    const terms = getComponentTerminals(comp.type);
    for (const term of terms) {
      const net = uf.find(terminalKey(comp.id, term.id));
      if (comp.type === 'arduino-uno') {
        if (term.role === 'gnd') {
          netGrounds.add(net);
        } else if (term.role === 'power-5v') {
          netFiveVolts.add(net);
          registerNetSource(net, '5V');
        } else if (term.role === 'digital' || term.role === 'analog') {
          registerNetSource(net, term.id);
        }
      } else if (comp.type === 'power-supply') {
        if (term.role === 'gnd') netGrounds.add(net);
        if (term.role === 'power-5v') {
          netFiveVolts.add(net);
          registerNetSource(net, '5V');
        }
      }
    }
  }

  // 2. Short circuit checks: 5V or Digital Pin directly on GND copper net
  let hasShortCircuit = false;
  for (const gndNet of netGrounds) {
    if (netFiveVolts.has(gndNet)) {
      hasShortCircuit = true;
      issues.push({
        id: `short-5v-${gndNet}`,
        severity: 'error',
        title: 'Short Circuit: 5V Connected Directly to GND',
        detail:
          'Power rail +5V has a zero-resistance path directly to GND. Remove the shorting wire immediately.',
      });
    }
    const sourcesOnGnd = netSources.get(gndNet);
    if (sourcesOnGnd) {
      for (const src of sourcesOnGnd) {
        if (src !== '5V') {
          hasShortCircuit = true;
          issues.push({
            id: `short-pin-${src}`,
            severity: 'error',
            title: `Short Circuit on Pin ${src}`,
            detail: `Arduino pin ${src} is wired directly to GND without a load or resistor.`,
          });
        }
      }
    }
  }

  // 3. Build passive traversal graph across resistors & closed push-buttons
  const adj = new Map<string, NetGraphEdge[]>();
  const addEdge = (fromNet: string, edge: NetGraphEdge) => {
    if (!adj.has(fromNet)) adj.set(fromNet, []);
    adj.get(fromNet)!.push(edge);
  };

  for (const comp of components) {
    if (comp.type === 'resistor') {
      const netA = uf.find(terminalKey(comp.id, 'termA'));
      const netB = uf.find(terminalKey(comp.id, 'termB'));
      const ohms = comp.props.resistanceOhms ?? 220;
      if (netA !== netB) {
        addEdge(netA, {
          toNet: netB,
          viaComponentId: comp.id,
          viaType: 'resistor',
          resistorOhms: ohms,
        });
        addEdge(netB, {
          toNet: netA,
          viaComponentId: comp.id,
          viaType: 'resistor',
          resistorOhms: ohms,
        });
      }
    } else if (comp.type === 'push-button') {
      if (pressedButtons.has(comp.id)) {
        const netA = uf.find(terminalKey(comp.id, 'in'));
        const netB = uf.find(terminalKey(comp.id, 'out'));
        if (netA !== netB) {
          addEdge(netA, {
            toNet: netB,
            viaComponentId: comp.id,
            viaType: 'button',
          });
          addEdge(netB, {
            toNet: netA,
            viaComponentId: comp.id,
            viaType: 'button',
          });
        }
      }
    }
  }

  // Helper: BFS from a starting net to find reachable sources or GND, tracking series resistance
  interface ReachInfo {
    foundSources: { source: string; totalOhms: number }[];
    foundGround: { totalOhms: number } | null;
  }

  const traceFromNet = (startNet: string): ReachInfo => {
    const visitedBestOhms = new Map<string, number>();
    const queue: { net: string; ohms: number }[] = [{ net: startNet, ohms: 0 }];
    visitedBestOhms.set(startNet, 0);

    const foundSourcesMap = new Map<string, number>();
    let bestGroundOhms: number | null = null;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const srcs = netSources.get(curr.net);
      if (srcs) {
        for (const s of srcs) {
          const prev = foundSourcesMap.get(s);
          if (prev === undefined || curr.ohms < prev) {
            foundSourcesMap.set(s, curr.ohms);
          }
        }
      }
      if (netGrounds.has(curr.net)) {
        if (bestGroundOhms === null || curr.ohms < bestGroundOhms) {
          bestGroundOhms = curr.ohms;
        }
      }

      const neighbors = adj.get(curr.net) ?? [];
      for (const edge of neighbors) {
        const nextOhms = curr.ohms + (edge.resistorOhms ?? 0);
        const existing = visitedBestOhms.get(edge.toNet);
        if (existing === undefined || nextOhms < existing) {
          visitedBestOhms.set(edge.toNet, nextOhms);
          queue.push({ net: edge.toNet, ohms: nextOhms });
        }
      }
    }

    return {
      foundSources: Array.from(foundSourcesMap.entries()).map(([source, totalOhms]) => ({
        source,
        totalOhms,
      })),
      foundGround: bestGroundOhms !== null ? { totalOhms: bestGroundOhms } : null,
    };
  };

  // 4. Validate each LED
  const ledPaths: ValidationResult['ledPaths'] = {};
  const leds = components.filter((c) => c.type === 'led');

  for (const led of leds) {
    const label = led.props.label || `${led.props.ledColor ?? 'red'} LED`;
    const anodeNet = uf.find(terminalKey(led.id, 'anode'));
    const cathodeNet = uf.find(terminalKey(led.id, 'cathode'));

    if (anodeNet === cathodeNet) {
      ledPaths[led.id] = {
        wired: false,
        reversed: false,
        hasResistor: false,
        resistorOhms: null,
        sourcePin: null,
        hasGroundPath: false,
      };
      issues.push({
        id: `led-shorted-${led.id}`,
        severity: 'error',
        componentId: led.id,
        title: `${label}: Terminals Shorted Together`,
        detail: 'Anode (+) and Cathode (-) are on the same conductive net.',
      });
      continue;
    }

    const anodeTrace = traceFromNet(anodeNet);
    const cathodeTrace = traceFromNet(cathodeNet);

    // Normal forward path: Anode reaches a signal/5V source, Cathode reaches GND
    const forwardSource = anodeTrace.foundSources[0] ?? null;
    const forwardGnd = cathodeTrace.foundGround;

    // Reverse path: Cathode reaches a signal/5V source, Anode reaches GND
    const reverseSource = cathodeTrace.foundSources[0] ?? null;
    const reverseGnd = anodeTrace.foundGround;

    if (!forwardSource && !forwardGnd && reverseSource && reverseGnd) {
      ledPaths[led.id] = {
        wired: false,
        reversed: true,
        hasResistor: reverseSource.totalOhms + reverseGnd.totalOhms >= 100,
        resistorOhms: reverseSource.totalOhms + reverseGnd.totalOhms || null,
        sourcePin: reverseSource.source,
        hasGroundPath: false,
      };
      issues.push({
        id: `led-reversed-${led.id}`,
        severity: 'error',
        componentId: led.id,
        title: `${label}: Polarity Reversed`,
        detail: `Cathode (-) is connected toward ${reverseSource.source} and Anode (+) toward GND. Swap the LED leads.`,
      });
      continue;
    }

    if (reverseSource && reverseGnd && (!forwardSource || !forwardGnd)) {
      ledPaths[led.id] = {
        wired: false,
        reversed: true,
        hasResistor: reverseSource.totalOhms + reverseGnd.totalOhms >= 100,
        resistorOhms: reverseSource.totalOhms + reverseGnd.totalOhms || null,
        sourcePin: reverseSource.source,
        hasGroundPath: false,
      };
      issues.push({
        id: `led-reversed-${led.id}`,
        severity: 'error',
        componentId: led.id,
        title: `${label}: Polarity Reversed`,
        detail: `Cathode (-) is facing ${reverseSource.source}. LEDs only conduct from Anode (+) to Cathode (-).`,
      });
      continue;
    }

    if (!forwardSource || !forwardGnd) {
      const missingPart =
        !forwardSource && !forwardGnd
          ? 'both Anode (+) signal/power and Cathode (-) GND connections'
          : !forwardSource
            ? 'Anode (+) connection to an Arduino pin or 5V'
            : 'Cathode (-) return path to GND';
      ledPaths[led.id] = {
        wired: false,
        reversed: false,
        hasResistor: false,
        resistorOhms: null,
        sourcePin: forwardSource?.source ?? null,
        hasGroundPath: Boolean(forwardGnd),
      };
      issues.push({
        id: `led-incomplete-${led.id}`,
        severity: 'error',
        componentId: led.id,
        title: `${label}: Incomplete Circuit`,
        detail: `Missing ${missingPart}.`,
      });
      continue;
    }

    const totalSeriesOhms = forwardSource.totalOhms + forwardGnd.totalOhms;
    const hasResistor = totalSeriesOhms >= 100;

    ledPaths[led.id] = {
      wired: true,
      reversed: false,
      hasResistor,
      resistorOhms: totalSeriesOhms > 0 ? totalSeriesOhms : null,
      sourcePin: forwardSource.source,
      hasGroundPath: true,
    };

    if (!hasResistor) {
      issues.push({
        id: `led-no-resistor-${led.id}`,
        severity: 'error',
        componentId: led.id,
        title: `${label}: Missing Current-Limiting Resistor`,
        detail: `LED on ${forwardSource.source} has ${totalSeriesOhms}Ω series resistance. Add a 220Ω–1kΩ resistor in series to prevent overcurrent burnout.`,
      });
    } else if (totalSeriesOhms > 3300) {
      issues.push({
        id: `led-high-resistor-${led.id}`,
        severity: 'warning',
        componentId: led.id,
        title: `${label}: Very High Resistance (${totalSeriesOhms}Ω)`,
        detail: 'Resistance above 3.3kΩ will make this LED noticeably dim.',
      });
    }
  }

  // 5. Validate Push Buttons (static topology check, ignoring pressed state)
  const buttonPaths: ValidationResult['buttonPaths'] = {};
  const buttons = components.filter((c) => c.type === 'push-button');
  for (const btn of buttons) {
    const label = btn.props.label || 'Push Button';
    const netIn = uf.find(terminalKey(btn.id, 'in'));
    const netOut = uf.find(terminalKey(btn.id, 'out'));
    const inTrace = traceFromNet(netIn);
    const outTrace = traceFromNet(netOut);

    const allSources = [...inTrace.foundSources, ...outTrace.foundSources];
    const pinSource = allSources.find((s) => s.source !== '5V')?.source ?? null;
    const hasReturn =
      Boolean(inTrace.foundGround || outTrace.foundGround) ||
      allSources.some((s) => s.source === '5V');

    buttonPaths[btn.id] = {
      connectedPin: pinSource,
      hasReturnPath: hasReturn,
    };

    if (!pinSource && !hasReturn) {
      issues.push({
        id: `btn-unwired-${btn.id}`,
        severity: 'warning',
        componentId: btn.id,
        title: `${label}: Not Connected`,
        detail: 'Wire one side to an Arduino digital input pin (e.g., D2) and the other to GND.',
      });
    } else if (pinSource && !hasReturn) {
      issues.push({
        id: `btn-no-return-${btn.id}`,
        severity: 'warning',
        componentId: btn.id,
        title: `${label}: Missing Ground/5V Return`,
        detail: `Connected to ${pinSource}, but the opposite terminal needs GND (or 5V) to register presses.`,
      });
    }
  }

  // 6. Validate Sensor Modules
  const sensorPaths: ValidationResult['sensorPaths'] = {};
  const sensors = components.filter((c) => c.type === 'sensor-module');
  for (const sensor of sensors) {
    const label = sensor.props.label || 'Sensor Module';
    const vccNet = uf.find(terminalKey(sensor.id, 'vcc'));
    const gndNet = uf.find(terminalKey(sensor.id, 'gnd'));
    const sigNet = uf.find(terminalKey(sensor.id, 'sig'));

    const vccOk = netFiveVolts.has(vccNet) || (netSources.get(vccNet)?.has('5V') ?? false);
    const gndOk = netGrounds.has(gndNet);
    const sigSources = Array.from(netSources.get(sigNet) ?? []).filter((s) => s !== '5V');
    const signalPin = sigSources[0] ?? null;

    sensorPaths[sensor.id] = {
      powered: vccOk && gndOk,
      signalPin,
    };

    if (!vccOk || !gndOk || !signalPin) {
      const missing: string[] = [];
      if (!vccOk) missing.push('VCC to 5V');
      if (!gndOk) missing.push('GND to GND');
      if (!signalPin) missing.push('SIG to an Arduino pin');
      issues.push({
        id: `sensor-unwired-${sensor.id}`,
        severity: 'error',
        componentId: sensor.id,
        title: `${label}: Incomplete Sensor Wiring`,
        detail: `Missing connection: ${missing.join(', ')}.`,
      });
    }
  }

  // 7. Validate Actuator Modules
  const actuatorPaths: ValidationResult['actuatorPaths'] = {};
  const actuators = components.filter((c) => c.type === 'actuator-module');
  for (const act of actuators) {
    const label = act.props.label || 'Actuator Module';
    const inNet = uf.find(terminalKey(act.id, 'in'));
    const gndNet = uf.find(terminalKey(act.id, 'gnd'));

    const gndOk = netGrounds.has(gndNet);
    const inSources = Array.from(netSources.get(inNet) ?? []);
    const drivePin = inSources[0] ?? null;

    actuatorPaths[act.id] = {
      wiredCorrectly: gndOk && Boolean(drivePin),
      drivePin,
    };

    if (!gndOk || !drivePin) {
      issues.push({
        id: `actuator-unwired-${act.id}`,
        severity: 'error',
        componentId: act.id,
        title: `${label}: Incomplete Actuator Wiring`,
        detail: `Connect IN to an Arduino output pin and GND to ground.`,
      });
    }
  }

  // 8. Traffic Light specific pin-assignment check (helpful guidance, not faked success)
  if (logic.mode === 'traffic-light' && hasArduino) {
    const expectedPins = [
      { role: 'Red', pin: logic.redPin },
      { role: 'Yellow', pin: logic.yellowPin },
      { role: 'Green', pin: logic.greenPin },
    ];
    const wiredPinSet = new Set(
      Object.values(ledPaths)
        .filter((p) => p.wired && p.hasResistor && p.sourcePin)
        .map((p) => p.sourcePin!)
    );
    const missingOutputs = expectedPins.filter((e) => !wiredPinSet.has(e.pin));
    if (leds.length === 0) {
      issues.push({
        id: 'traffic-no-leds',
        severity: 'error',
        title: 'Traffic Light Circuit Requires LEDs',
        detail: 'Add Red, Yellow, and Green LEDs with series resistors to simulate traffic signals.',
      });
    } else if (missingOutputs.length > 0) {
      issues.push({
        id: 'traffic-pin-mismatch',
        severity: 'warning',
        title: 'Traffic Light Signal Pin(s) Unassigned',
        detail: `Logic expects valid LED circuits on ${missingOutputs
          .map((m) => `${m.role} (${m.pin})`)
          .join(', ')}. Unwired signals will stay dark in the Real-World View.`,
      });
    }
  }

  const hasCriticalErrors = issues.some((i) => i.severity === 'error');
  return {
    valid: !hasCriticalErrors && !hasShortCircuit && hasAnyPower,
    hasArduino,
    hasShortCircuit,
    issues,
    ledPaths,
    buttonPaths,
    sensorPaths,
    actuatorPaths,
  };
}
