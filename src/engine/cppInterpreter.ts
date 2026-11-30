export interface CppSyntaxError {
  line: number;
  message: string;
}

export type CppValue = number | string;

type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'ident'; name: string }
  | { kind: 'unary'; op: string; arg: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'call'; name: string; args: Expr[] };

type Stmt =
  | { kind: 'vardecl'; name: string; init: Expr | null; line: number }
  | { kind: 'assign'; name: string; op: string; expr: Expr; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'if'; cond: Expr; thenBranch: Stmt[]; elseBranch: Stmt[]; line: number }
  | { kind: 'for'; init: Stmt | null; cond: Expr | null; step: Stmt | null; body: Stmt[]; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number };

export interface ParsedCppProgram {
  defines: Record<string, Expr>;
  globals: Stmt[];
  setupBody: Stmt[];
  loopBody: Stmt[];
}

interface Token {
  type: 'num' | 'str' | 'ident' | 'op' | 'punct' | 'eof';
  value: string;
  line: number;
}

const PIN_NUM_TO_ID: Record<number, string> = {
  2: 'D2',
  3: 'D3',
  4: 'D4',
  5: 'D5',
  6: 'D6',
  7: 'D7',
  8: 'D8',
  9: 'D9',
  10: 'D10',
  11: 'D11',
  12: 'D12',
  13: 'D13',
  14: 'A0',
  15: 'A1',
  16: 'A2',
};

export function normalizeArduinoPin(val: CppValue): string | null {
  if (typeof val === 'number') {
    const rounded = Math.round(val);
    return PIN_NUM_TO_ID[rounded] ?? null;
  }
  const upper = String(val).trim().toUpperCase();
  if (/^D([2-9]|1[0-3])$/.test(upper)) return upper;
  if (/^A[0-2]$/.test(upper)) return upper;
  const n = Number(upper);
  if (!Number.isNaN(n)) return PIN_NUM_TO_ID[Math.round(n)] ?? null;
  return null;
}

function preprocessAndTokenize(code: string): {
  tokens: Token[];
  defines: Record<string, string>;
  error?: CppSyntaxError;
} {
  const defines: Record<string, string> = {};
  const lines = code.split('\n');
  const cleanedLines: string[] = [];
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    // Strip block comments
    let out = '';
    let idx = 0;
    while (idx < line.length) {
      if (inBlockComment) {
        const end = line.indexOf('*/', idx);
        if (end === -1) {
          idx = line.length;
        } else {
          inBlockComment = false;
          idx = end + 2;
        }
      } else {
        if (line[idx] === '/' && line[idx + 1] === '*') {
          inBlockComment = true;
          idx += 2;
        } else if (line[idx] === '/' && line[idx + 1] === '/') {
          break;
        } else {
          out += line[idx];
          idx++;
        }
      }
    }

    const trimmed = out.trim();
    if (trimmed.startsWith('#define ')) {
      const m = trimmed.match(/^#define\s+([A-Za-z_]\w*)\s+(.+)$/);
      if (m) {
        defines[m[1]] = m[2].trim();
      }
      cleanedLines.push('');
    } else if (trimmed.startsWith('#include')) {
      cleanedLines.push('');
    } else {
      cleanedLines.push(out);
    }
  }

  const tokens: Token[] = [];
  const src = cleanedLines.join('\n');
  let i = 0;
  let line = 1;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // String literal
    if (ch === '"') {
      i++;
      let s = '';
      while (i < src.length && src[i] !== '"' && src[i] !== '\n') {
        if (src[i] === '\\' && i + 1 < src.length) {
          i++;
        }
        s += src[i];
        i++;
      }
      if (src[i] !== '"') {
        return { tokens: [], defines, error: { line, message: 'Unterminated string literal' } };
      }
      i++;
      tokens.push({ type: 'str', value: s, line });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let numStr = '';
      while (i < src.length && /[0-9.]/.test(src[i])) {
        numStr += src[i++];
      }
      tokens.push({ type: 'num', value: numStr, line });
      continue;
    }

    // Identifier / keyword / Serial.println
    if (/[A-Za-z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[A-Za-z0-9_.]/.test(src[i])) {
        id += src[i++];
      }
      tokens.push({ type: 'ident', value: id, line });
      continue;
    }

    // Two-char operators
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/='].includes(two)) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }

    if ('+-*/%<>=!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line });
      i++;
      continue;
    }

    if ('(){}[];,'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, line });
      i++;
      continue;
    }

    return { tokens: [], defines, error: { line, message: `Unexpected character '${ch}'` } };
  }

  tokens.push({ type: 'eof', value: '', line });
  return { tokens, defines };
}

const TYPE_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'float',
  'double',
  'bool',
  'boolean',
  'byte',
  'char',
  'unsigned',
  'const',
  'static',
]);

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }

  private consume(): Token {
    const t = this.peek();
    this.pos++;
    return t;
  }

  private expect(type: Token['type'], value?: string): Token {
    const t = this.peek();
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw {
        line: t.line,
        message: `Expected '${value ?? type}' but found '${t.value || 'end of file'}'`,
      };
    }
    return this.consume();
  }

  private match(type: Token['type'], value?: string): boolean {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      this.consume();
      return true;
    }
    return false;
  }

  private skipTypeQualifiers(): boolean {
    let sawType = false;
    while (this.peek().type === 'ident' && TYPE_KEYWORDS.has(this.peek().value)) {
      sawType = true;
      this.consume();
    }
    return sawType;
  }

  parseProgram(definesRaw: Record<string, string>): ParsedCppProgram {
    const defines: Record<string, Expr> = {};
    for (const [k, v] of Object.entries(definesRaw)) {
      const tokRes = preprocessAndTokenize(v);
      if (!tokRes.error && tokRes.tokens.length > 1) {
        const subParser = new Parser(tokRes.tokens);
        defines[k] = subParser.parseExpr();
      }
    }

    const globals: Stmt[] = [];
    let setupBody: Stmt[] = [];
    let loopBody: Stmt[] = [];

    while (this.peek().type !== 'eof') {
      const startLine = this.peek().line;
      const sawType = this.skipTypeQualifiers();
      const nameTok = this.expect('ident');

      // Function definition
      if (this.match('punct', '(')) {
        // Consume parameters (if any) until ')'
        while (this.peek().type !== 'eof' && !(this.peek().type === 'punct' && this.peek().value === ')')) {
          this.consume();
        }
        this.expect('punct', ')');
        const body = this.parseBlock();
        if (nameTok.value === 'setup') setupBody = body;
        else if (nameTok.value === 'loop') loopBody = body;
      } else if (sawType) {
        let init: Expr | null = null;
        if (this.match('op', '=')) {
          init = this.parseExpr();
        }
        this.expect('punct', ';');
        globals.push({ kind: 'vardecl', name: nameTok.value, init, line: startLine });
      } else {
        throw { line: startLine, message: `Unexpected top-level identifier '${nameTok.value}'` };
      }
    }

    return { defines, globals, setupBody, loopBody };
  }

  private parseBlock(): Stmt[] {
    this.expect('punct', '{');
    const stmts: Stmt[] = [];
    while (this.peek().type !== 'eof' && !(this.peek().type === 'punct' && this.peek().value === '}')) {
      stmts.push(this.parseStmt());
    }
    this.expect('punct', '}');
    return stmts;
  }

  private parseStmtOrBlock(): Stmt[] {
    if (this.peek().type === 'punct' && this.peek().value === '{') {
      return this.parseBlock();
    }
    return [this.parseStmt()];
  }

  private parseStmt(): Stmt {
    const t = this.peek();
    if (t.type === 'ident' && t.value === 'if') {
      this.consume();
      this.expect('punct', '(');
      const cond = this.parseExpr();
      this.expect('punct', ')');
      const thenBranch = this.parseStmtOrBlock();
      let elseBranch: Stmt[] = [];
      if (this.peek().type === 'ident' && this.peek().value === 'else') {
        this.consume();
        elseBranch = this.parseStmtOrBlock();
      }
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'while') {
      this.consume();
      this.expect('punct', '(');
      const cond = this.parseExpr();
      this.expect('punct', ')');
      const body = this.parseStmtOrBlock();
      return { kind: 'while', cond, body, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'for') {
      this.consume();
      this.expect('punct', '(');
      let init: Stmt | null = null;
      if (!this.match('punct', ';')) {
        init = this.parseSimpleClause();
        this.expect('punct', ';');
      }
      let cond: Expr | null = null;
      if (!this.match('punct', ';')) {
        cond = this.parseExpr();
        this.expect('punct', ';');
      }
      let step: Stmt | null = null;
      if (!(this.peek().type === 'punct' && this.peek().value === ')')) {
        step = this.parseSimpleClause();
      }
      this.expect('punct', ')');
      const body = this.parseStmtOrBlock();
      return { kind: 'for', init, cond, step, body, line: t.line };
    }

    const stmt = this.parseSimpleClause();
    this.expect('punct', ';');
    return stmt;
  }

  private parseSimpleClause(): Stmt {
    const startLine = this.peek().line;
    if (this.skipTypeQualifiers()) {
      const nameTok = this.expect('ident');
      let init: Expr | null = null;
      if (this.match('op', '=')) {
        init = this.parseExpr();
      }
      return { kind: 'vardecl', name: nameTok.value, init, line: startLine };
    }

    if (
      this.peek().type === 'ident' &&
      this.peek(1).type === 'op' &&
      ['=', '+=', '-=', '*=', '/=', '++', '--'].includes(this.peek(1).value)
    ) {
      const nameTok = this.consume();
      const opTok = this.consume();
      if (opTok.value === '++' || opTok.value === '--') {
        return {
          kind: 'assign',
          name: nameTok.value,
          op: opTok.value,
          expr: { kind: 'num', value: 1 },
          line: startLine,
        };
      }
      const expr = this.parseExpr();
      return { kind: 'assign', name: nameTok.value, op: opTok.value, expr, line: startLine };
    }

    const expr = this.parseExpr();
    return { kind: 'expr', expr, line: startLine };
  }

  parseExpr(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('op', '||')) {
      const right = this.parseAnd();
      left = { kind: 'binary', op: '||', left, right };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseEq();
    while (this.match('op', '&&')) {
      const right = this.parseEq();
      left = { kind: 'binary', op: '&&', left, right };
    }
    return left;
  }

  private parseEq(): Expr {
    let left = this.parseRel();
    while (this.peek().type === 'op' && (this.peek().value === '==' || this.peek().value === '!=')) {
      const op = this.consume().value;
      const right = this.parseRel();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseRel(): Expr {
    let left = this.parseAdd();
    while (
      this.peek().type === 'op' &&
      ['<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      const right = this.parseAdd();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseMul();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (
      this.peek().type === 'op' &&
      (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === '%')
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.peek().type === 'op' && (this.peek().value === '!' || this.peek().value === '-' || this.peek().value === '+')) {
      const op = this.consume().value;
      return { kind: 'unary', op, arg: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (t.type === 'num') {
      this.consume();
      return { kind: 'num', value: Number(t.value) };
    }
    if (t.type === 'str') {
      this.consume();
      return { kind: 'str', value: t.value };
    }
    if (t.type === 'punct' && t.value === '(') {
      this.consume();
      const inner = this.parseExpr();
      this.expect('punct', ')');
      return inner;
    }
    if (t.type === 'ident') {
      const name = this.consume().value;
      if (this.match('punct', '(')) {
        const args: Expr[] = [];
        if (!(this.peek().type === 'punct' && this.peek().value === ')')) {
          args.push(this.parseExpr());
          while (this.match('punct', ',')) {
            args.push(this.parseExpr());
          }
        }
        this.expect('punct', ')');
        return { kind: 'call', name, args };
      }
      return { kind: 'ident', name };
    }
    throw { line: t.line, message: `Unexpected token '${t.value || 'EOF'}' in expression` };
  }
}

export function parseCppSketch(code: string): {
  program: ParsedCppProgram | null;
  error: CppSyntaxError | null;
} {
  const tok = preprocessAndTokenize(code);
  if (tok.error) {
    return { program: null, error: tok.error };
  }
  try {
    const parser = new Parser(tok.tokens);
    const program = parser.parseProgram(tok.defines);
    return { program, error: null };
  } catch (err: unknown) {
    const e = err as Partial<CppSyntaxError>;
    return {
      program: null,
      error: {
        line: e.line ?? 1,
        message: e.message ?? 'Syntax error in Arduino sketch',
      },
    };
  }
}

interface ExecFrame {
  stmts: Stmt[];
  pc: number;
  kind: 'block' | 'loop-body' | 'root-loop';
  loopCond?: Expr | null;
  loopStep?: Stmt | null;
}

export interface CppVmState {
  program: ParsedCppProgram;
  vars: Record<string, CppValue>;
  pinStates: Record<string, boolean>;
  pinModes: Record<string, 'OUTPUT' | 'INPUT' | 'POWER' | 'GND'>;
  inputPullups: Set<string>;
  frames: ExecFrame[];
  waitRemainingMs: number;
  setupDone: boolean;
  serialLogs: string[];
  elapsedMs: number;
  runtimeError: string | null;
}

export interface CppIoContext {
  readDigitalPin: (pinId: string, pullup: boolean) => boolean;
  readAnalogPin: (pinId: string) => number;
}

const BUILTIN_CONSTANTS: Record<string, number> = {
  HIGH: 1,
  LOW: 0,
  true: 1,
  false: 0,
  OUTPUT: 1,
  INPUT: 0,
  INPUT_PULLUP: 2,
  A0: 14,
  A1: 15,
  A2: 16,
};

function evalExpr(expr: Expr, vm: CppVmState, io: CppIoContext): CppValue {
  switch (expr.kind) {
    case 'num':
      return expr.value;
    case 'str':
      return expr.value;
    case 'ident': {
      if (expr.name in vm.vars) return vm.vars[expr.name];
      if (expr.name in vm.program.defines) {
        return evalExpr(vm.program.defines[expr.name], vm, io);
      }
      if (expr.name in BUILTIN_CONSTANTS) return BUILTIN_CONSTANTS[expr.name];
      return 0;
    }
    case 'unary': {
      const v = Number(evalExpr(expr.arg, vm, io));
      if (expr.op === '!') return v === 0 ? 1 : 0;
      if (expr.op === '-') return -v;
      return v;
    }
    case 'binary': {
      if (expr.op === '&&') {
        return Number(evalExpr(expr.left, vm, io)) !== 0 &&
          Number(evalExpr(expr.right, vm, io)) !== 0
          ? 1
          : 0;
      }
      if (expr.op === '||') {
        return Number(evalExpr(expr.left, vm, io)) !== 0 ||
          Number(evalExpr(expr.right, vm, io)) !== 0
          ? 1
          : 0;
      }
      const l = evalExpr(expr.left, vm, io);
      const r = evalExpr(expr.right, vm, io);
      if (expr.op === '+' && (typeof l === 'string' || typeof r === 'string')) {
        return `${l}${r}`;
      }
      const ln = Number(l);
      const rn = Number(r);
      switch (expr.op) {
        case '+':
          return ln + rn;
        case '-':
          return ln - rn;
        case '*':
          return ln * rn;
        case '/':
          return rn === 0 ? 0 : ln / rn;
        case '%':
          return rn === 0 ? 0 : ln % rn;
        case '<':
          return ln < rn ? 1 : 0;
        case '<=':
          return ln <= rn ? 1 : 0;
        case '>':
          return ln > rn ? 1 : 0;
        case '>=':
          return ln >= rn ? 1 : 0;
        case '==':
          return ln === rn ? 1 : 0;
        case '!=':
          return ln !== rn ? 1 : 0;
      }
      return 0;
    }
    case 'call': {
      const args = expr.args.map((a) => evalExpr(a, vm, io));
      switch (expr.name) {
        case 'pinMode': {
          const pin = normalizeArduinoPin(args[0] ?? 0);
          const modeVal = Number(args[1] ?? 0);
          if (pin) {
            if (modeVal === 1) {
              vm.pinModes[pin] = 'OUTPUT';
              vm.inputPullups.delete(pin);
            } else {
              vm.pinModes[pin] = 'INPUT';
              if (modeVal === 2) vm.inputPullups.add(pin);
              else vm.inputPullups.delete(pin);
            }
          }
          return 0;
        }
        case 'digitalWrite': {
          const pin = normalizeArduinoPin(args[0] ?? 0);
          const high = Number(args[1] ?? 0) !== 0;
          if (pin) {
            vm.pinStates[pin] = high;
          }
          return 0;
        }
        case 'digitalRead': {
          const pin = normalizeArduinoPin(args[0] ?? 0);
          if (!pin) return 0;
          return io.readDigitalPin(pin, vm.inputPullups.has(pin)) ? 1 : 0;
        }
        case 'analogRead':
        case 'readSensor': {
          const pin = normalizeArduinoPin(args[0] ?? 14);
          if (!pin) return 0;
          return io.readAnalogPin(pin);
        }
        case 'readMeters': {
          const pin = normalizeArduinoPin(args[0] ?? 14);
          if (!pin) return 0;
          return io.readAnalogPin(pin) / 100.0;
        }
        case 'delay': {
          const ms = Math.max(0, Number(args[0] ?? 0));
          vm.waitRemainingMs = ms;
          return 0;
        }
        case 'delaySeconds': {
          const ms = Math.max(0, Number(args[0] ?? 0) * 1000);
          vm.waitRemainingMs = ms;
          return 0;
        }
        case 'millis':
          return vm.elapsedMs;
        case 'Serial.begin':
          return 0;
        case 'Serial.print':
        case 'Serial.println': {
          const msg = args.map((a) => String(a)).join(' ');
          vm.serialLogs.push(msg);
          if (vm.serialLogs.length > 40) {
            vm.serialLogs = vm.serialLogs.slice(-40);
          }
          return 0;
        }
        case 'min':
          return Math.min(Number(args[0] ?? 0), Number(args[1] ?? 0));
        case 'max':
          return Math.max(Number(args[0] ?? 0), Number(args[1] ?? 0));
        case 'abs':
          return Math.abs(Number(args[0] ?? 0));
        default:
          return 0;
      }
    }
  }
}

function execSimpleStmt(stmt: Stmt, vm: CppVmState, io: CppIoContext) {
  if (stmt.kind === 'vardecl') {
    vm.vars[stmt.name] = stmt.init ? evalExpr(stmt.init, vm, io) : 0;
  } else if (stmt.kind === 'assign') {
    const cur = Number(vm.vars[stmt.name] ?? 0);
    if (stmt.op === '++') vm.vars[stmt.name] = cur + 1;
    else if (stmt.op === '--') vm.vars[stmt.name] = cur - 1;
    else {
      const val = evalExpr(stmt.expr, vm, io);
      if (stmt.op === '=') vm.vars[stmt.name] = val;
      else if (stmt.op === '+=') vm.vars[stmt.name] = cur + Number(val);
      else if (stmt.op === '-=') vm.vars[stmt.name] = cur - Number(val);
      else if (stmt.op === '*=') vm.vars[stmt.name] = cur * Number(val);
      else if (stmt.op === '/=') vm.vars[stmt.name] = Number(val) === 0 ? 0 : cur / Number(val);
    }
  } else if (stmt.kind === 'expr') {
    evalExpr(stmt.expr, vm, io);
  }
}

export function createCppVm(program: ParsedCppProgram): CppVmState {
  return {
    program,
    vars: {},
    pinStates: { '5V': true },
    pinModes: {
      '5V': 'POWER',
      GND: 'GND',
      GND2: 'GND',
      GND_TOP: 'GND',
      D13: 'OUTPUT',
      D12: 'OUTPUT',
      D11: 'OUTPUT',
      D10: 'OUTPUT',
      D9: 'OUTPUT',
      D8: 'OUTPUT',
      D7: 'OUTPUT',
      D6: 'OUTPUT',
      D5: 'OUTPUT',
      D4: 'OUTPUT',
      D3: 'OUTPUT',
      D2: 'INPUT',
      A0: 'INPUT',
      A1: 'INPUT',
      A2: 'INPUT',
    },
    inputPullups: new Set(),
    frames: [],
    waitRemainingMs: 0,
    setupDone: false,
    serialLogs: [],
    elapsedMs: 0,
    runtimeError: null,
  };
}

export function stepCppVm(vm: CppVmState, dtMs: number, io: CppIoContext): void {
  vm.elapsedMs += dtMs;

  // Run globals & setup once on first tick
  if (!vm.setupDone) {
    for (const g of vm.program.globals) {
      execSimpleStmt(g, vm, io);
    }
    vm.frames = [
      { stmts: vm.program.setupBody, pc: 0, kind: 'block' },
    ];
    let setupSteps = 0;
    while (vm.frames.length > 0 && setupSteps < 200) {
      setupSteps++;
      const top = vm.frames[vm.frames.length - 1];
      if (top.pc >= top.stmts.length) {
        vm.frames.pop();
        continue;
      }
      const st = top.stmts[top.pc++];
      if (st.kind === 'if') {
        const branch = Number(evalExpr(st.cond, vm, io)) !== 0 ? st.thenBranch : st.elseBranch;
        if (branch.length > 0) vm.frames.push({ stmts: branch, pc: 0, kind: 'block' });
      } else {
        execSimpleStmt(st, vm, io);
      }
    }
    vm.waitRemainingMs = 0;
    vm.setupDone = true;
    vm.frames = [{ stmts: vm.program.loopBody, pc: 0, kind: 'root-loop' }];
  }

  if (vm.waitRemainingMs > 0) {
    vm.waitRemainingMs = Math.max(0, vm.waitRemainingMs - dtMs);
    if (vm.waitRemainingMs > 0) {
      return;
    }
  }

  if (vm.program.loopBody.length === 0) return;

  let ops = 0;
  const maxOpsPerTick = 300;

  while (ops < maxOpsPerTick) {
    ops++;
    if (vm.frames.length === 0) {
      vm.frames.push({ stmts: vm.program.loopBody, pc: 0, kind: 'root-loop' });
      // Yield one tick after completing a full loop() pass so zero-delay loops stay reactive at 10Hz
      break;
    }

    const top = vm.frames[vm.frames.length - 1];
    if (top.pc >= top.stmts.length) {
      if (top.kind === 'loop-body') {
        if (top.loopStep) execSimpleStmt(top.loopStep, vm, io);
        const keepGoing = top.loopCond ? Number(evalExpr(top.loopCond, vm, io)) !== 0 : true;
        if (keepGoing) {
          top.pc = 0;
          continue;
        }
      }
      vm.frames.pop();
      continue;
    }

    const st = top.stmts[top.pc++];

    if (st.kind === 'if') {
      const condVal = Number(evalExpr(st.cond, vm, io)) !== 0;
      const branch = condVal ? st.thenBranch : st.elseBranch;
      if (branch.length > 0) {
        vm.frames.push({ stmts: branch, pc: 0, kind: 'block' });
      }
    } else if (st.kind === 'while') {
      const condVal = Number(evalExpr(st.cond, vm, io)) !== 0;
      if (condVal && st.body.length > 0) {
        vm.frames.push({
          stmts: st.body,
          pc: 0,
          kind: 'loop-body',
          loopCond: st.cond,
          loopStep: null,
        });
      }
    } else if (st.kind === 'for') {
      if (st.init) execSimpleStmt(st.init, vm, io);
      const condVal = st.cond ? Number(evalExpr(st.cond, vm, io)) !== 0 : true;
      if (condVal && st.body.length > 0) {
        vm.frames.push({
          stmts: st.body,
          pc: 0,
          kind: 'loop-body',
          loopCond: st.cond,
          loopStep: st.step,
        });
      }
    } else {
      execSimpleStmt(st, vm, io);
      if (vm.waitRemainingMs > 0) {
        break;
      }
    }
  }
}
