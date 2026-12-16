// Generadores de preguntas de los minijuegos. Todos salen de los contenidos de la Guía TP 2027
// (Game Discreta) y se generan y corrigen en el servidor.
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = arr => [...new Set(arr)];

/* Opciones: la correcta más distractores distintos, mezcladas. */
function opciones(correcta, distractores, total = 4) {
  const otras = uniq(distractores.filter(d => d !== correcta));
  return shuffle([correcta, ...shuffle(otras).slice(0, total - 1)]);
}

/* =================== D1 · Lógica proposicional =================== */
const V = v => ({ op: 'var', v });
const NOT = a => ({ op: 'not', a });
const BIN = (op, a, b) => ({ op, a, b });
const SYM = { and: '∧', or: '∨', imp: '→', iff: '↔' };

function fmt(f, top = true) {
  if (f.op === 'var') return f.v;
  if (f.op === 'not') return '¬' + fmt(f.a, false);
  const s = `${fmt(f.a, false)} ${SYM[f.op]} ${fmt(f.b, false)}`;
  return top ? s : `(${s})`;
}
function evalF(f, env) {
  switch (f.op) {
    case 'var': return env[f.v];
    case 'not': return !evalF(f.a, env);
    case 'and': return evalF(f.a, env) && evalF(f.b, env);
    case 'or': return evalF(f.a, env) || evalF(f.b, env);
    case 'imp': return !evalF(f.a, env) || evalF(f.b, env);
    case 'iff': return evalF(f.a, env) === evalF(f.b, env);
  }
}
function varsOf(f, s = new Set()) {
  if (f.op === 'var') s.add(f.v); else { varsOf(f.a, s); if (f.b) varsOf(f.b, s); }
  return [...s].sort();
}
function todasLasFilas(vs) {
  return Array.from({ length: 1 << vs.length }, (_, m) => Object.fromEntries(vs.map((v, i) => [v, !!(m & (1 << i))])));
}
function clasificar(f) {
  const filas = todasLasFilas(varsOf(f));
  const t = filas.filter(env => evalF(f, env)).length;
  return t === filas.length ? 'Tautología' : t === 0 ? 'Contradicción' : 'Contingencia';
}
function equivalentes(f, g) {
  const vs = uniq([...varsOf(f), ...varsOf(g)]);
  return todasLasFilas(vs).every(env => evalF(f, env) === evalF(g, env));
}
function randF(depth, vars) {
  if (depth <= 0 || Math.random() < 0.2) return Math.random() < 0.25 ? NOT(V(pick(vars))) : V(pick(vars));
  if (Math.random() < 0.15) return NOT(randF(depth - 1, vars));
  return BIN(pick(['and', 'or', 'imp', 'iff']), randF(depth - 1, vars), randF(depth - 1, vars));
}
// Leyes lógicas que aparecen en la guía, como tautologías con subfórmulas intercambiables.
const TAUT = [
  (A) => BIN('or', A, NOT(A)),
  (A, B) => BIN('iff', BIN('imp', A, B), BIN('imp', NOT(B), NOT(A))),
  (A, B) => BIN('imp', BIN('and', BIN('imp', A, B), A), B),
  (A, B) => BIN('imp', BIN('and', BIN('imp', A, B), NOT(B)), NOT(A)),
  (A, B) => BIN('iff', NOT(BIN('and', A, B)), BIN('or', NOT(A), NOT(B))),
  (A, B, C) => BIN('imp', BIN('and', BIN('imp', A, B), BIN('imp', B, C)), BIN('imp', A, C)),
  (A, B) => BIN('imp', BIN('and', A, B), A),
  (A, B) => BIN('imp', A, BIN('or', A, B)),
  (A, B) => BIN('imp', BIN('and', BIN('or', A, B), NOT(A)), B),
];
const distintos = () => { const [a, b, c] = shuffle(['p', 'q', 'r']); return [V(a), V(b), Math.random() < 0.5 ? V(c) : NOT(V(c))]; };
const atom = () => Math.random() < 0.7 ? V(pick(['p', 'q', 'r'])) : NOT(V(pick(['p', 'q', 'r'])));

// Pares para "¿son equivalentes?" (Ejercicio 3 y 7 del Desafío 1).
const PARES_EQ = [
  (A, B) => [BIN('imp', A, B), BIN('or', NOT(A), B)],
  (A, B) => [BIN('imp', A, B), BIN('imp', NOT(B), NOT(A))],
  (A, B) => [BIN('imp', A, B), BIN('imp', B, A)],
  (A, B) => [NOT(BIN('and', A, B)), BIN('or', NOT(A), NOT(B))],
  (A, B) => [NOT(BIN('and', A, B)), BIN('and', NOT(A), NOT(B))],
  (A, B) => [NOT(BIN('or', A, B)), BIN('and', NOT(A), NOT(B))],
  (A, B) => [NOT(BIN('imp', A, B)), BIN('and', A, NOT(B))],
  (A, B) => [NOT(BIN('imp', A, B)), BIN('imp', NOT(A), NOT(B))],
  (A, B, C) => [BIN('and', A, BIN('or', B, C)), BIN('or', BIN('and', A, B), BIN('and', A, C))],
  (A, B, C) => [BIN('imp', A, BIN('or', B, C)), BIN('or', BIN('imp', A, B), BIN('imp', A, C))],
  (A, B, C) => [BIN('or', A, BIN('and', B, C)), BIN('and', BIN('or', A, B), C)],
  (A, B) => [BIN('iff', NOT(A), NOT(B)), BIN('iff', A, B)],
  (A, B) => [BIN('and', A, BIN('or', NOT(A), B)), BIN('and', A, B)],
];

function juegoClasificar() {
  if (Math.random() < 0.35) {
    const [a, b, c] = distintos();
    const [f, g] = pick(PARES_EQ)(a, b, c);
    const eq = equivalentes(f, g);
    return {
      prompt: '¿Son equivalentes estas dos proposiciones?',
      formula: `${fmt(f)}   y   ${fmt(g)}`,
      kind: 'choice', options: ['Son equivalentes', 'No son equivalentes'],
      answer: eq ? 'Son equivalentes' : 'No son equivalentes',
      explicacion: eq ? 'Tienen el mismo valor de verdad en todas las filas de la tabla: el bicondicional entre ellas es una tautología.'
        : 'Hay al menos una fila de la tabla de verdad en la que una es V y la otra es F.',
    };
  }
  const objetivo = pick(['Tautología', 'Contradicción', 'Contingencia']);
  let f;
  for (let i = 0; i < 200; i++) {
    if (objetivo === 'Tautología') f = pick(TAUT)(...distintos());
    else if (objetivo === 'Contradicción') f = Math.random() < 0.6 ? NOT(pick(TAUT)(...distintos())) : BIN('and', atom(), NOT(atom()));
    else f = randF(2, ['p', 'q', 'r']);
    if (clasificar(f) === objetivo && varsOf(f).length >= 2) break;
  }
  const real = clasificar(f);
  return {
    prompt: '¿Cómo se clasifica esta proposición?',
    formula: fmt(f), kind: 'choice', options: ['Tautología', 'Contradicción', 'Contingencia'], answer: real,
    explicacion: real === 'Tautología' ? 'Es verdadera en todas las filas de su tabla de verdad.'
      : real === 'Contradicción' ? 'Es falsa en todas las filas de su tabla de verdad.'
        : 'Tiene filas verdaderas y filas falsas en su tabla de verdad.',
  };
}

function juegoValorVerdad() {
  let f;
  do { f = randF(3, ['p', 'q', 'r']); } while (varsOf(f).length < 3 || fmt(f).length < 14 || fmt(f).length > 40);
  const env = { p: Math.random() < 0.5, q: Math.random() < 0.5, r: Math.random() < 0.5 };
  const val = evalF(f, env) ? 'V' : 'F';
  const asig = Object.entries(env).map(([k, v]) => `${k} = ${v ? 'V' : 'F'}`).join(',  ');
  return {
    prompt: `Si ${asig}, ¿cuál es el valor de verdad de la proposición?`,
    formula: fmt(f), kind: 'choice', options: ['V', 'F'], answer: val,
    explicacion: `Con esa asignación la proposición resulta ${val === 'V' ? 'verdadera' : 'falsa'}.`,
  };
}

/* Circuitos de llaves (Desafío 1, Ejercicio 2): serie = ∧, paralelo = ∨. */
const LIT = (v, neg) => ({ op: 'lit', v, neg });
function circuitoLlaves() {
  const vars = ['p', 'q', 'r'];
  const lit = () => LIT(pick(vars), Math.random() < 0.35);
  const rama = () => {
    if (Math.random() < 0.5) return lit();
    const [x, y] = shuffle(vars);
    return { op: pick(['and', 'or']), a: LIT(x, Math.random() < 0.35), b: LIT(y, Math.random() < 0.35) };
  };
  let c;
  do {
    c = { op: pick(['and', 'or']), a: rama(), b: rama() };
    if (Math.random() < 0.4) c = { op: c.op === 'and' ? 'or' : 'and', a: c, b: lit() };
  } while (contarLits(c) < 3 || contarLits(c) > 6);
  return c;
}
function contarLits(c) { return c.op === 'lit' ? 1 : contarLits(c.a) + contarLits(c.b); }
function llaveAF(c) { return c.op === 'lit' ? (c.neg ? NOT(V(c.v)) : V(c.v)) : BIN(c.op, llaveAF(c.a), llaveAF(c.b)); }
function mutarLlaves(c) {
  const copia = JSON.parse(JSON.stringify(c));
  const nodos = [];
  (function rec(n) { nodos.push(n); if (n.op !== 'lit') { rec(n.a); rec(n.b); } })(copia);
  const n = pick(nodos);
  if (n.op === 'lit') n.neg = !n.neg; else n.op = n.op === 'and' ? 'or' : 'and';
  return copia;
}
function juegoLlaves() {
  const c = circuitoLlaves();
  const f = llaveAF(c);
  const visual = { type: 'llaves', circuito: c };
  if (Math.random() < 0.5) {
    const correcta = fmt(f);
    const distractores = [];
    for (let i = 0; i < 30 && distractores.length < 6; i++) { const g = llaveAF(mutarLlaves(c)); if (!equivalentes(g, f)) distractores.push(fmt(g)); }
    return {
      prompt: '¿Qué proposición representa este circuito de llaves?', visual, kind: 'choice',
      options: opciones(correcta, distractores), answer: correcta,
      explicacion: 'Las llaves en serie se conectan con ∧ y las ramas en paralelo con ∨. Una llave marcada ¬p se cierra cuando p es F.',
    };
  }
  const env = { p: Math.random() < 0.5, q: Math.random() < 0.5, r: Math.random() < 0.5 };
  const pasa = evalF(f, env);
  return {
    prompt: `Si ${['p', 'q', 'r'].map(k => `${k} = ${env[k] ? 'V' : 'F'}`).join(',  ')}, ¿pasa corriente por el circuito?`,
    visual, kind: 'choice', options: ['Sí, pasa corriente', 'No pasa corriente'],
    answer: pasa ? 'Sí, pasa corriente' : 'No pasa corriente',
    explicacion: `El circuito representa ${fmt(f)}, que con esos valores es ${pasa ? 'V' : 'F'}.`,
  };
}

/* =================== D2 · Conjuntos =================== */
// Expresiones de conjuntos evaluadas sobre las regiones del diagrama de Venn (bit 0 = A, bit 1 = B, bit 2 = C).
const S = i => ({ t: 's', i });
const U_ = (a, b) => ({ t: 'u', a, b });
const I_ = (a, b) => ({ t: 'i', a, b });
const D_ = (a, b) => ({ t: 'd', a, b });
const X_ = (a, b) => ({ t: 'x', a, b }); // diferencia simétrica
const C_ = a => ({ t: 'c', a });
const evalSet = (e, r) => e.t === 's' ? !!(r & (1 << e.i)) : e.t === 'c' ? !evalSet(e.a, r)
  : e.t === 'u' ? evalSet(e.a, r) || evalSet(e.b, r) : e.t === 'i' ? evalSet(e.a, r) && evalSet(e.b, r)
    : e.t === 'd' ? evalSet(e.a, r) && !evalSet(e.b, r) : evalSet(e.a, r) !== evalSet(e.b, r);
const SOP = { u: '∪', i: '∩', d: '−', x: '△' };
// El complemento se escribe con ~ y el sitio lo dibuja con una barra arriba, como en la guía.
function fmtSet(e, top = true) {
  if (e.t === 's') return 'ABC'[e.i];
  if (e.t === 'c') return e.a.t === 's' ? '~' + fmtSet(e.a, false) : `~(${fmtSet(e.a, true)})`;
  const s = `${fmtSet(e.a, false)} ${SOP[e.t]} ${fmtSet(e.b, false)}`;
  return top ? s : `(${s})`;
}
const [A, B, C] = [S(0), S(1), S(2)];
const EXPR2 = [U_(A, B), I_(A, B), D_(A, B), D_(B, A), X_(A, B), C_(A), C_(B), C_(U_(A, B)), C_(I_(A, B)), I_(C_(A), B), U_(C_(A), B)];
const EXPR3 = [
  I_(I_(A, B), C), D_(I_(A, B), C), I_(U_(A, B), C), U_(A, I_(B, C)), U_(I_(A, B), C), D_(C, U_(A, B)), I_(X_(A, B), C),
  I_(A, X_(B, C)), C_(U_(U_(A, B), C)), U_(I_(A, C), I_(B, C)), D_(A, U_(B, C)), U_(U_(I_(A, B), I_(A, C)), I_(B, C)),
  I_(A, C_(C)), X_(I_(A, B), C), D_(U_(A, B), I_(A, B)), I_(C_(A), I_(B, C)), U_(D_(A, B), D_(B, A)),
];
const regionesDe = (e, n) => Array.from({ length: 1 << n }, (_, r) => r).filter(r => evalSet(e, r));
const firma = (e, n) => regionesDe(e, n).join(',');

function juegoVenn() {
  const n = Math.random() < 0.4 ? 2 : 3;
  const lista = n === 2 ? EXPR2 : EXPR3;
  const e = pick(lista);
  const f = firma(e, n);
  const vistos = new Set([f]);
  const distractores = [];
  for (const d of shuffle(lista)) { const fd = firma(d, n); if (!vistos.has(fd) && fd) { vistos.add(fd); distractores.push(fmtSet(d)); } }
  const correcta = fmtSet(e);
  return {
    prompt: '¿Qué operación de conjuntos representa la zona sombreada?',
    visual: { type: 'venn', n, regiones: regionesDe(e, n) },
    kind: 'choice', options: opciones(correcta, distractores), answer: correcta,
    explicacion: `La zona sombreada es ${correcta.replace(/~/g, 'complemento de ')}.`,
  };
}

const setStr = s => '{' + [...s].sort((a, b) => a - b).join(', ') + '}';
function juegoCardinales() {
  const tipo = pick(['ops', 'ops', 'ops3', 'dos', 'tres']);
  if (tipo === 'dos') {
    // Ejercicio 5 del Desafío 2: preferencias de dos marcas.
    const total = rnd(18, 40), soloA = rnd(2, 8), ambas = rnd(2, 8), soloB = rnd(2, 8);
    const ninguna = total - soloA - ambas - soloB;
    if (ninguna < 0) return juegoCardinales();
    const q = pick([
      ['¿Cuántos prefirieron la marca A?', soloA + ambas, `|A| = (A y no B) + (A y B) = ${soloA} + ${ambas}`],
      ['¿Cuántos prefirieron la marca B?', soloB + ambas, `|B| = (No A, sí B) + (A y B) = ${soloB} + ${ambas}`],
      ['¿Cuántos prefirieron la marca A o la marca B?', soloA + soloB + ambas, `|A ∪ B| = ${total} − ${ninguna}`],
    ]);
    return {
      prompt: `A ${total} estudiantes se les preguntó por las gaseosas A y B. ${soloA} prefirieron A y no B, ${ambas} prefirieron las dos y ${soloB + ninguna} no prefirieron A. Además, ${ninguna} no prefirieron ninguna. ${q[0]}`,
      kind: 'number', answer: String(q[1]), explicacion: `${q[2]} = ${q[1]}.`,
    };
  }
  if (tipo === 'tres') {
    // Ejercicio 6 del Desafío 2: Matemáticas, Física y Química.
    const t = rnd(5, 30), mf = t + rnd(2, 12), mq = t + rnd(2, 12), fq = t + rnd(2, 12);
    const m = mf + mq - t + rnd(0, 10), f = mf + fq - t + rnd(0, 10), qq = mq + fq - t + rnd(0, 10);
    const opcionesQ = [
      ['¿Cuántos alumnos hay en total?', m + f + qq - mf - mq - fq + t, `|M ∪ F ∪ Q| = ${m} + ${f} + ${qq} − ${mf} − ${mq} − ${fq} + ${t}`],
      ['¿Cuántos estudian Matemáticas y Física, pero no Química?', mf - t, `|(M ∩ F) − Q| = ${mf} − ${t}`],
      ['¿Cuántos estudian solamente Química?', qq - mq - fq + t, `|Q − (M ∪ F)| = ${qq} − ${mq} − ${fq} + ${t}`],
    ];
    const q = pick(opcionesQ);
    return {
      prompt: `En un aula todos estudian al menos una materia: ${m} estudian Matemáticas, ${f} Física y ${qq} Química; ${mf} Matemáticas y Física, ${mq} Matemáticas y Química, ${fq} Física y Química, y ${t} las tres. ${q[0]}`,
      kind: 'number', answer: String(q[1]), explicacion: `Por inclusión y exclusión: ${q[2]} = ${q[1]}.`,
    };
  }
  const U = Array.from({ length: 10 }, (_, i) => i + 1);
  const sub = () => new Set(shuffle(U).slice(0, rnd(3, 6)));
  const sA = sub(), sB = sub(), sC = sub();
  const sets = [sA, sB, sC];
  const n = tipo === 'ops3' ? 3 : 2;
  const e = tipo === 'ops3'
    ? pick([I_(A, X_(B, C)), X_(X_(C, A), B), I_(U_(A, B), C), D_(A, U_(B, C)), C_(X_(B, C))])
    : pick([U_(A, B), I_(A, B), D_(A, B), X_(A, B), C_(A), D_(B, A)]);
  const R = U.filter(x => evalSet(e, sets.reduce((m, s, i) => m | (s.has(x) ? 1 << i : 0), 0)));
  return {
    prompt: `U = {1, …, 10},  A = ${setStr(sA)},  B = ${setStr(sB)}${n === 3 ? `,  C = ${setStr(sC)}` : ''}. ¿Cuántos elementos tiene el resultado?`,
    formula: fmtSet(e), kind: 'number', answer: String(R.length),
    explicacion: `Por extensión el resultado es ${R.length ? setStr(R) : '∅'}: ${R.length} elemento${R.length === 1 ? '' : 's'}.`,
  };
}

/* =================== D3-1 · Estructuras algebraicas =================== */
function tablaGrupo(n, letras) {
  // Grupo cíclico Zn o, con 4 elementos, el grupo de Klein; con las letras mezcladas.
  const klein = n === 4 && Math.random() < 0.4;
  const op = (i, j) => klein ? i ^ j : (i + j) % n;
  const nombres = shuffle(letras.slice(0, n));
  return nombres.map((_, i) => nombres.map((__, j) => nombres[op(i, j)]));
}
function juegoTabla() {
  const n = pick([3, 4, 4]);
  const elems = ['a', 'b', 'c', 'd'].slice(0, n);
  // Filas y columnas en orden alfabético.
  const tabla = reindexar(tablaGrupo(n, elems), elems);
  const variante = pick(['grupo', 'grupo', 'sin-neutro', 'no-conmutativa', 'no-lci']);
  const T = tabla.map(r => r.slice());
  if (variante === 'sin-neutro') { const i = rnd(0, n - 1); T[i] = T[i].map((v, j) => T[(i + 1) % n][j]); }
  if (variante === 'no-conmutativa') { let i, j; do { i = rnd(0, n - 1); j = rnd(0, n - 1); } while (i === j); const otra = elems.find(x => x !== T[i][j]); T[i][j] = otra; }
  if (variante === 'no-lci') { T[rnd(0, n - 1)][rnd(0, n - 1)] = 'e'; }
  const neutro = elems.find((x, i) => T[i].every((v, j) => v === elems[j]) && T.every((row, k) => row[i] === elems[k])) || null;
  const conm = T.every((row, i) => row.every((v, j) => v === T[j][i]));
  const lci = T.every(row => row.every(v => elems.includes(v)));
  const visual = { type: 'tabla', op: '*', elementos: elems, filas: T };
  const conj = `A = {${elems.join(', ')}}`;
  const pregunta = pick(lci ? (neutro ? ['neutro', 'conm', 'sim', 'sim'] : ['neutro', 'conm']) : ['lci', 'lci', 'neutro']);
  if (pregunta === 'lci') return {
    prompt: `Sea ${conj} y "*" definida por la tabla. ¿"*" es una ley de composición interna en A?`, visual,
    kind: 'choice', options: ['Sí', 'No'], answer: lci ? 'Sí' : 'No',
    explicacion: lci ? 'Todos los resultados de la tabla pertenecen a A.' : 'Hay un resultado de la tabla que no pertenece a A, así que no es cerrada.',
  };
  if (pregunta === 'neutro') return {
    prompt: `Sea ${conj} y "*" definida por la tabla. ¿Cuál es el elemento neutro?`, visual,
    kind: 'choice', options: [...elems, 'No tiene'], answer: neutro || 'No tiene',
    explicacion: neutro ? `La fila y la columna de ${neutro} repiten exactamente los encabezados.` : 'Ninguna fila (con su columna) repite exactamente los encabezados.',
  };
  if (pregunta === 'conm') return {
    prompt: `Sea ${conj} y "*" definida por la tabla. ¿"*" cumple la propiedad conmutativa?`, visual,
    kind: 'choice', options: ['Sí', 'No'], answer: conm ? 'Sí' : 'No',
    explicacion: conm ? 'La tabla es simétrica respecto de la diagonal principal.' : 'La tabla no es simétrica respecto de la diagonal principal: hay x * y distinto de y * x.',
  };
  const x = pick(elems);
  const i = elems.indexOf(x);
  const sim = elems.find((y, j) => T[i][j] === neutro && T[j][i] === neutro) || 'No tiene';
  return {
    prompt: `Sea ${conj} y "*" definida por la tabla. ¿Cuál es el simétrico de ${x}?`, visual,
    kind: 'choice', options: [...elems, 'No tiene'], answer: sim,
    explicacion: sim === 'No tiene' ? `En la fila de ${x} no aparece el neutro ${neutro}.` : `${x} * ${sim} = ${neutro}, que es el neutro.`,
  };
}
// Reordena la tabla para que filas y columnas sigan el orden de "elems".
// En tablaGrupo la posición 0 es el neutro, así que la primera fila da el nombre de cada posición.
function reindexar(base, elems) {
  const pos = x => base[0].indexOf(x);
  return elems.map(x => elems.map(y => base[pos(x)][pos(y)]));
}

/* =================== D3-2 · Álgebra de Boole: compuertas =================== */
// Expresiones booleanas: '·' producto, '+' suma, '~' complemento (el sitio lo dibuja con barra arriba).
const GATE = { AND: (a, b) => a && b, OR: (a, b) => a || b, NAND: (a, b) => !(a && b), NOR: (a, b) => !(a || b) };
function fmtGate(tipo, x, y) {
  const par = s => /\+/.test(s) && !/^~\(/.test(s) ? `(${s})` : s;
  if (tipo === 'AND') return `${par(x)}·${par(y)}`;
  if (tipo === 'OR') return `${x} + ${y}`;
  if (tipo === 'NAND') return `~(${par(x)}·${par(y)})`;
  return `~(${x} + ${y})`;
}
function circuitoCompuertas() {
  const vars = ['A', 'B', 'C'];
  const entrada = () => ({ v: pick(vars), neg: Math.random() < 0.3 });
  let g1, g2;
  do {
    g1 = { tipo: pick(['AND', 'OR', 'NAND', 'NOR']), ins: [entrada(), entrada()] };
    g2 = { tipo: pick(['AND', 'OR', 'NAND', 'NOR']), ins: [entrada(), entrada()] };
  } while (g1.ins[0].v === g1.ins[1].v || g2.ins[0].v === g2.ins[1].v || new Set([...g1.ins, ...g2.ins].map(x => x.v)).size < 3);
  const g3 = { tipo: pick(['AND', 'OR']) };
  return { g1, g2, g3 };
}
const entStr = e => (e.neg ? '~' : '') + e.v;
function exprCompuertas(c) {
  const e1 = fmtGate(c.g1.tipo, entStr(c.g1.ins[0]), entStr(c.g1.ins[1]));
  const e2 = fmtGate(c.g2.tipo, entStr(c.g2.ins[0]), entStr(c.g2.ins[1]));
  return fmtGate(c.g3.tipo, e1, e2);
}
function evalCompuertas(c, env) {
  const ev = e => e.neg ? !env[e.v] : env[e.v];
  const o1 = GATE[c.g1.tipo](ev(c.g1.ins[0]), ev(c.g1.ins[1]));
  const o2 = GATE[c.g2.tipo](ev(c.g2.ins[0]), ev(c.g2.ins[1]));
  return GATE[c.g3.tipo](o1, o2);
}
function tablaCompuertas(c) { return todasLasFilas(['A', 'B', 'C']).map(env => evalCompuertas(c, env) ? 1 : 0).join(''); }
function juegoCompuertas() {
  const c = circuitoCompuertas();
  const visual = { type: 'compuertas', circuito: c };
  if (Math.random() < 0.5) {
    const correcta = exprCompuertas(c);
    const t = tablaCompuertas(c);
    const distractores = [];
    for (let i = 0; i < 40 && distractores.length < 6; i++) {
      const m = JSON.parse(JSON.stringify(c));
      const g = pick(['g1', 'g2', 'g3']);
      if (g === 'g3') m.g3.tipo = m.g3.tipo === 'AND' ? 'OR' : 'AND';
      else if (Math.random() < 0.5) m[g].tipo = pick(['AND', 'OR', 'NAND', 'NOR'].filter(x => x !== m[g].tipo));
      else { const e = pick(m[g].ins); e.neg = !e.neg; }
      if (tablaCompuertas(m) !== t) distractores.push(exprCompuertas(m));
    }
    return {
      prompt: '¿Qué función booleana corresponde a este circuito digital?', visual, kind: 'choice',
      options: opciones(correcta, distractores), answer: correcta,
      explicacion: 'Se lee de izquierda a derecha: cada compuerta aplica su operación a sus entradas y la última combina los dos resultados.',
    };
  }
  const env = { A: Math.random() < 0.5, B: Math.random() < 0.5, C: Math.random() < 0.5 };
  const y = evalCompuertas(c, env) ? '1' : '0';
  return {
    prompt: `Con A = ${+env.A}, B = ${+env.B} y C = ${+env.C}, ¿cuánto vale la salida Y?`, visual,
    kind: 'choice', options: ['0', '1'], answer: y,
    explicacion: `Y = ${exprCompuertas(c).replace(/~/g, '¬')}, que con esas entradas da ${y}.`,
  };
}

/* =================== D4-1 · Grafos y árboles =================== */
function grafoConexo() {
  const n = rnd(5, 6);
  const nombres = 'ABCDEF'.slice(0, n).split('');
  const edges = new Set();
  const key = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  const orden = shuffle(nombres);
  for (let i = 1; i < n; i++) edges.add(key(orden[i], orden[rnd(0, i - 1)]));
  const extra = rnd(1, n);
  for (let i = 0; i < extra * 3 && edges.size < n - 1 + extra; i++) { const a = pick(nombres), b = pick(nombres); if (a !== b) edges.add(key(a, b)); }
  const pos = {};
  nombres.forEach((v, i) => { const ang = -Math.PI / 2 + (2 * Math.PI * i) / n; pos[v] = { x: Math.round(150 + 105 * Math.cos(ang)), y: Math.round(130 + 105 * Math.sin(ang)) }; });
  const lista = [...edges].map(e => e.split('-'));
  const grado = Object.fromEntries(nombres.map(v => [v, lista.filter(([a, b]) => a === v || b === v).length]));
  return { nombres, lista, grado, pos };
}
function juegoGrafos() {
  const g = grafoConexo();
  const visual = { type: 'grafo', nodes: g.nombres.map(v => ({ id: v, ...g.pos[v] })), edges: g.lista };
  const tipo = pick(['grado', 'grado', 'suma', 'euler', 'ciclico', 'maximal']);
  if (tipo === 'grado') { const v = pick(g.nombres); return { prompt: `¿Cuál es el grado del vértice ${v}?`, kind: 'number', visual, answer: String(g.grado[v]), explicacion: `${v} es extremo de ${g.grado[v]} arista${g.grado[v] === 1 ? '' : 's'}.` }; }
  if (tipo === 'suma') { const s = 2 * g.lista.length; return { prompt: '¿Cuánto da la suma de los grados de todos los vértices?', kind: 'number', visual, answer: String(s), explicacion: `La suma de grados es el doble de la cantidad de aristas: 2 · ${g.lista.length} = ${s}.` }; }
  if (tipo === 'ciclico') { const c = g.lista.length - g.nombres.length + 1; return { prompt: 'El grafo es conexo. ¿Cuál es su número cíclico?', kind: 'number', visual, answer: String(c), explicacion: `Número cíclico = aristas − vértices + 1 = ${g.lista.length} − ${g.nombres.length} + 1 = ${c}.` }; }
  if (tipo === 'maximal') { const k = g.nombres.length - 1; return { prompt: '¿Cuántas aristas tiene un árbol maximal (de expansión) de este grafo?', kind: 'number', visual, answer: String(k), explicacion: `Un árbol maximal conecta los ${g.nombres.length} vértices sin ciclos: tiene ${g.nombres.length} − 1 = ${k} aristas. Para obtenerlo se quitan tantas aristas como indica el número cíclico (${g.lista.length - k}).` }; }
  const impares = g.nombres.filter(v => g.grado[v] % 2 === 1);
  const si = impares.length === 0 || impares.length === 2;
  return {
    prompt: '¿Tiene este grafo un recorrido euleriano (camino o ciclo que use cada arista una sola vez)?',
    kind: 'choice', options: ['Sí', 'No'], visual, answer: si ? 'Sí' : 'No',
    explicacion: `Tiene ${impares.length} vértice${impares.length === 1 ? '' : 's'} de grado impar${impares.length ? ' (' + impares.join(', ') + ')' : ''}. Un grafo conexo tiene recorrido euleriano si tiene 0 o 2 vértices de grado impar.`,
  };
}

/* Árboles rotulados y recorridos (Desafío 4-1, Ejercicios 6 y 7; ítem 5.3.3 de AED). */
function arbolExpresion(prof) {
  if (prof === 0 || (prof < 3 && Math.random() < 0.3)) return { l: String(rnd(1, 9)) };
  return { l: pick(['+', '−', '*', '/']), a: arbolExpresion(prof - 1), b: arbolExpresion(prof - 1) };
}
const preorden = t => t.a ? [t.l, ...preorden(t.a), ...preorden(t.b)] : [t.l];
const enorden = t => t.a ? [...enorden(t.a), t.l, ...enorden(t.b)] : [t.l];
const postorden = t => t.a ? [...postorden(t.a), ...postorden(t.b), t.l] : [t.l];
function tamArbol(t) { return t.a ? 1 + tamArbol(t.a) + tamArbol(t.b) : 1; }
function dibujoArbol(t) {
  const nodes = [], edges = [];
  let orden = 0, P = 0;
  (function rec(n, d) {
    P = Math.max(P, d);
    const izq = n.a ? rec(n.a, d + 1) : null;
    const id = nodes.length;
    nodes.push({ id, label: n.l, x: orden++, y: d });
    const der = n.b ? rec(n.b, d + 1) : null;
    if (izq !== null) edges.push([id, izq]);
    if (der !== null) edges.push([id, der]);
    return id;
  })(t, 0);
  const W = Math.max(1, orden - 1);
  return { type: 'arbol', nodes: nodes.map(nd => ({ id: nd.id, label: nd.label, x: Math.round(30 + (nd.x / W) * 300), y: Math.round(28 + nd.y * (P ? 170 / P : 0)) })), edges };
}
function juegoArbol() {
  let t;
  do { t = arbolExpresion(3); } while (tamArbol(t) < 5 || tamArbol(t) > 11);
  const rec = { 'pre-orden': preorden(t), 'en-orden': enorden(t), 'post-orden': postorden(t) };
  const cual = pick(Object.keys(rec));
  const str = a => a.join(' ');
  const correcta = str(rec[cual]);
  const distractores = [...Object.values(rec).map(str), str(rec['pre-orden'].slice().reverse()), str([...rec['post-orden']].reverse())];
  const visual = dibujoArbol(t);
  return {
    prompt: `¿Cuál es el recorrido ${cual.toUpperCase()} de este árbol rotulado?`, visual, kind: 'choice',
    options: opciones(correcta, distractores), answer: correcta, mono: true,
    explicacion: cual === 'pre-orden' ? 'Pre-orden: raíz, subárbol izquierdo, subárbol derecho.'
      : cual === 'en-orden' ? 'En-orden: subárbol izquierdo, raíz, subárbol derecho.' : 'Post-orden: subárbol izquierdo, subárbol derecho, raíz.',
  };
}

/* =================== D5 · Análisis combinatorio =================== */
const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
const Vnr = (n, r) => fact(n) / fact(n - r);
const Cnr = (n, r) => Vnr(n, r) / fact(r);
function juegoCombinatoria() {
  const t = rnd(0, 12);
  const q = (prompt, ans, exp) => ({ prompt, kind: 'number', answer: String(ans), explicacion: exp });
  switch (t) {
    case 0: { const n = rnd(4, 8); return q(`¿De cuántas formas pueden quedar clasificados ${n} equipos de la facultad que participan en un torneo de programación?`, fact(n), `Permutaciones: P${n} = ${n}! = ${fact(n)}.`); }
    case 1: { const n = rnd(4, 8); return q(`¿De cuántas formas distintas pueden sentarse ${n} personas en una fila de ${n} butacas?`, fact(n), `Permutaciones: ${n}! = ${fact(n)}.`); }
    case 2: { const n = rnd(6, 12); return q(`En una carrera de 100 metros participan ${n} corredores. ¿De cuántas maneras se pueden repartir las medallas de oro, plata y bronce?`, Vnr(n, 3), `Importa el orden y no se repite: V(${n}, 3) = ${n} · ${n - 1} · ${n - 2} = ${Vnr(n, 3)}.`); }
    case 3: { const n = rnd(6, 15); return q(`¿De cuántas formas se pueden cubrir los puestos de presidente, vicepresidente y tesorero de un club si hay ${n} candidatos?`, Vnr(n, 3), `Arreglos sin repetición: V(${n}, 3) = ${Vnr(n, 3)}.`); }
    case 4: { const r = rnd(2, 4); return q(`¿Cuántos números de ${r} cifras distintas se pueden formar con las cifras del 1 al 9?`, Vnr(9, r), `Arreglos: V(9, ${r}) = ${Vnr(9, r)}.`); }
    case 5: { const n = rnd(10, 35); return q(`En una clase de ${n} alumnos se quiere elegir un comité de tres. ¿Cuántos comités diferentes se pueden formar?`, Cnr(n, 3), `No importa el orden: C(${n}, 3) = ${Cnr(n, 3)}.`); }
    case 6: { const n = rnd(5, 15); return q(`A una reunión asisten ${n} personas y se saludan todas entre sí. ¿Cuántos saludos hubo?`, Cnr(n, 2), `Cada saludo es un par sin orden: C(${n}, 2) = ${Cnr(n, 2)}.`); }
    case 7: { const n = rnd(4, 10); return q(`¿Cuántos partidos diferentes se pueden jugar entre ${n} equipos de fútbol, si cada par se enfrenta una vez?`, Cnr(n, 2), `Combinaciones: C(${n}, 2) = ${Cnr(n, 2)}.`); }
    case 8: { const n = rnd(6, 10); return q(`De un grupo de ${n} personas, ¿cuántos equipos distintos de básquet (5 jugadores) se pueden armar?`, Cnr(n, 5), `Combinaciones: C(${n}, 5) = ${Cnr(n, 5)}.`); }
    case 9: { const r = rnd(3, 5); return q(`¿Cuántos números de ${r} cifras se pueden formar usando las cifras 1, 2 y 3 (se pueden repetir)?`, 3 ** r, `Arreglos con repetición: 3^${r} = ${3 ** r}.`); }
    case 10: { const k = rnd(2, 3); return q(`¿Cuántos resultados posibles hay al arrojar ${k} dados simultáneamente?`, 6 ** k, `Arreglos con repetición: 6^${k} = ${6 ** k}.`); }
    case 11: {
      const n = rnd(4, 7), anillo = Math.random() < 0.5;
      return anillo
        ? q(`${n} computadoras se conectan en una red de anillo doble (comunicación en ambos sentidos). ¿Cuántas disposiciones diferentes hay?`, fact(n - 1) / 2, `Permutación circular sin sentido: (${n} − 1)! / 2 = ${fact(n - 1) / 2}.`)
        : q(`${n} computadoras se conectan en una red lineal sobre un cable recto, con comunicación en ambos sentidos (1 2 3… es lo mismo que …3 2 1). ¿De cuántas formas se pueden disponer?`, fact(n) / 2, `Cada orden y su inverso son el mismo: ${n}! / 2 = ${fact(n) / 2}.`);
    }
    default: {
      const n = rnd(5, 10), r = rnd(2, n - 2), pideC = Math.random() < 0.5;
      return q(`Calculá ${pideC ? `C(${n}, ${r})` : `V(${n}, ${r})`}.`, pideC ? Cnr(n, r) : Vnr(n, r), pideC ? `C(n, r) = n! / (r! (n − r)!) = ${Cnr(n, r)}.` : `V(n, r) = n! / (n − r)! = ${Vnr(n, r)}.`);
    }
  }
}

/* =================== D6 · Inducción matemática =================== */
// Las igualdades de los Ejercicios 1 a 5 y de los complementarios del Desafío 6.
const INDUCCION = [
  { izq: '5 + 9 + 13 + … + (4n + 1)', der: 'n(2n + 3)', t: i => 4 * i + 1, tk1: '4(k + 1) + 1', otros: ['4k + 1', '4(k + 1)', '(k + 1)(2k + 5)'] },
  { izq: '1·3 + 2·4 + 3·5 + … + n(n + 2)', der: 'n(n + 1)(2n + 7) / 6', t: i => i * (i + 2), tk1: '(k + 1)(k + 3)', otros: ['k(k + 2)', '(k + 1)(k + 2)', '(k + 1) + 2'] },
  { izq: '0·1 + 1·2 + … + (n − 1)n', der: 'n(n − 1)(n + 1) / 3', t: i => (i - 1) * i, tk1: 'k(k + 1)', otros: ['(k − 1)k', '(k + 1)(k + 2)', 'k + 1'] },
  { izq: '1³ + 3³ + 5³ + … + (2n − 1)³', der: 'n²(2n² − 1)', t: i => (2 * i - 1) ** 3, tk1: '(2k + 1)³', otros: ['(2k − 1)³', '(2k + 2)³', '(k + 1)³'] },
  { izq: '1 + 3 + 5 + 7 + … + (2n − 1)', der: 'n²', t: i => 2 * i - 1, tk1: '2k + 1', otros: ['2k − 1', '2k + 2', '(k + 1)²'] },
  { izq: '1 + 2 + 3 + … + n', der: 'n(n + 1) / 2', t: i => i, tk1: 'k + 1', otros: ['k', 'k + 2', '(k + 1)(k + 2) / 2'] },
];
function juegoInduccion() {
  const f = pick(INDUCCION);
  const formula = `${f.izq} = ${f.der}`;
  if (Math.random() < 0.55) {
    const n = rnd(2, 5);
    let s = 0; for (let i = 1; i <= n; i++) s += f.t(i);
    return {
      prompt: `En la igualdad que se demuestra por inducción, ¿cuánto vale el miembro izquierdo para n = ${n}?`,
      formula, kind: 'number', answer: String(s),
      explicacion: `Sumando los ${n} primeros términos se obtiene ${s}, que coincide con el miembro derecho evaluado en n = ${n}.`,
    };
  }
  return {
    prompt: 'En el paso inductivo, suponiendo que vale para n = k, ¿qué término se suma al miembro izquierdo para llegar a n = k + 1?',
    formula, kind: 'choice', options: opciones(f.tk1, f.otros), answer: f.tk1, mono: true,
    explicacion: `El término general evaluado en n = k + 1 es ${f.tk1}. Se suma a ambos lados de la hipótesis inductiva.`,
  };
}

/* =================== D7 · Relaciones de recurrencia =================== */
function juegoRecurrencia() {
  const t = rnd(0, 6);
  const sec = (a, rel) => ({ prompt: '¿Cuál es el término que sigue en la sucesión?', formula: a.slice(0, a.length - 1).join(',  ') + ',  …', kind: 'number', answer: String(a[a.length - 1]), explicacion: `La relación de recurrencia es ${rel}, así que el término que sigue es ${a[a.length - 1]}.` });
  if (t <= 1) { const a1 = rnd(-3, 12), d = pick([-4, -3, -2, 2, 3, 4, 5, 7]); const a = [a1]; for (let i = 1; i < 6; i++) a.push(a[i - 1] + d); return sec(a, `aₙ = aₙ₋₁ ${d < 0 ? '− ' + -d : '+ ' + d} (sucesión aritmética)`); }
  if (t === 2) { const a = [rnd(1, 4), rnd(2, 6)]; for (let i = 2; i < 7; i++) a.push(a[i - 1] + a[i - 2]); return sec(a, 'aₙ = aₙ₋₁ + aₙ₋₂'); }
  if (t === 3) { const a = [1, 1]; for (let i = 2; i < 6; i++) a.push(2 * a[i - 1] * a[i - 2]); return sec(a, 'aₙ = 2 · aₙ₋₁ · aₙ₋₂, con a₁ = a₂ = 1'); }
  if (t === 4) {
    const c = pick([1000, 2000, 5000]), n = rnd(1, 2);
    const v = Math.round(c * 1.12 ** n * 100) / 100;
    return { prompt: `Se invierten $${c} al 12% de interés anual compuesto. Si Aₙ = 1,12 · Aₙ₋₁ con A₀ = ${c}, ¿cuánto vale A${'₀₁₂'[n]}?`, kind: 'number', answer: String(v), explicacion: `A${'₀₁₂'[n]} = ${c} · 1,12${n === 2 ? '²' : ''} = ${String(v).replace('.', ',')}.` };
  }
  if (t === 5) { const n = rnd(4, 7); return { prompt: `Con la definición recursiva n! = n · (n − 1)! y 0! = 1, ¿cuánto vale ${n}!?`, kind: 'number', answer: String(fact(n)), explicacion: `${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' · ')} = ${fact(n)}.` }; }
  const a = rnd(2, 5), b = rnd(2, 4);
  return { prompt: `La función potencia(a, b) devuelve 1 si b = 0 y, si no, a · potencia(a, b − 1). ¿Qué valor devuelve potencia(${a}, ${b})?`, kind: 'number', answer: String(a ** b), explicacion: `Hace ${b} multiplicaciones sucesivas: ${Array(b).fill(a).join(' · ')} = ${a ** b}.` };
}

/* =================== Juegos interactivos =================== */
// Encendé la lámpara: el estudiante abre y cierra las llaves (p, q, r) sobre el circuito.
function juegoLampara() {
  let c, f, verdaderas;
  do {
    c = circuitoLlaves(); f = llaveAF(c);
    verdaderas = todasLasFilas(['p', 'q', 'r']).filter(env => evalF(f, env)).length;
  } while (verdaderas < 1 || verdaderas > 4);
  const objetivo = Math.random() < 0.8;
  let fijo = null;
  if (objetivo && Math.random() < 0.5) {
    // Una restricción extra, siempre que tenga solución.
    const opciones = [];
    for (const v of ['p', 'q', 'r']) for (const val of [true, false]) {
      if (todasLasFilas(['p', 'q', 'r']).some(env => env[v] === val && evalF(f, env))) opciones.push({ v, val });
    }
    fijo = pick(opciones);
  }
  const ejemplo = todasLasFilas(['p', 'q', 'r']).find(env => evalF(f, env) === objetivo && (!fijo || env[fijo.v] === fijo.val));
  const enStr = env => ['p', 'q', 'r'].map(k => `${k}=${env[k] ? 'V' : 'F'}`).join(', ');
  return {
    prompt: objetivo
      ? `Tocá las variables para abrir o cerrar las llaves y encendé la lámpara${fijo ? ` con ${fijo.v} = ${fijo.val ? 'V' : 'F'}` : ''}.`
      : 'Tocá las variables para abrir o cerrar las llaves y dejá la lámpara apagada.',
    visual: { type: 'lampara', circuito: c },
    kind: 'lampara',
    answer: enStr(ejemplo),
    datos: { c, objetivo, fijo },
    explicacion: `El circuito es ${fmt(f)}. Una ${objetivo ? 'manera de encenderla' : 'manera de dejarla apagada'} es ${enStr(ejemplo)}.`,
  };
}

// Pintá el Venn: el estudiante marca las zonas del diagrama.
function juegoPintar() {
  const n = Math.random() < 0.35 ? 2 : 3;
  const lista = n === 2 ? EXPR2 : EXPR3;
  let e;
  do { e = pick(lista); } while (!regionesDe(e, n).length);
  return {
    prompt: 'Tocá las zonas del diagrama de Venn que forman esta operación y después confirmá.',
    formula: fmtSet(e),
    visual: { type: 'pintar', n },
    kind: 'pintar',
    answer: regionesDe(e, n).join(','),
    datos: { n, regiones: regionesDe(e, n) },
    explicacion: `${fmtSet(e).replace(/~/g, 'complemento de ')} ocupa ${regionesDe(e, n).length} zona${regionesDe(e, n).length === 1 ? '' : 's'} del diagrama.`,
  };
}

// Camino mínimo: el estudiante arma la ruta de A a F tocando vértices.
function juegoCamino() {
  const nombres = ['A', 'B', 'C', 'D', 'E', 'F'];
  const pos = { A: { x: 30, y: 120 }, B: { x: 130, y: 40 }, C: { x: 130, y: 200 }, D: { x: 250, y: 40 }, E: { x: 250, y: 200 }, F: { x: 350, y: 120 } };
  const posibles = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'E'], ['B', 'E'], ['C', 'D'], ['D', 'E'], ['D', 'F'], ['E', 'F']];
  let edges, dist, prev;
  for (;;) {
    edges = posibles.filter(() => Math.random() < 0.8).map(([a, b]) => ({ a, b, w: rnd(1, 9) }));
    ({ dist, prev } = dijkstra(nombres, edges, 'A'));
    // Que haya camino y que no sea la arista directa más obvia.
    if (Number.isFinite(dist.F) && edges.length >= 7) break;
  }
  const ruta = []; for (let v = 'F'; v; v = prev[v]) ruta.unshift(v);
  return {
    prompt: 'Armá el camino más corto de A a F tocando los vértices en orden. El número de cada arista es su peso.',
    visual: { type: 'camino', nodes: nombres.map(id => ({ id, ...pos[id] })), edges },
    kind: 'camino',
    answer: ruta.join(' → '),
    datos: { edges, min: dist.F },
    explicacion: `El camino mínimo pesa ${dist.F}: ${ruta.join(' → ')}. Dijkstra lo encuentra fijando, paso a paso, el vértice más cercano a A.`,
  };
}
function dijkstra(nombres, edges, origen) {
  const dist = Object.fromEntries(nombres.map(v => [v, Infinity])), prev = {}, hecho = new Set();
  dist[origen] = 0;
  while (hecho.size < nombres.length) {
    const u = nombres.filter(v => !hecho.has(v)).sort((a, b) => dist[a] - dist[b])[0];
    if (!Number.isFinite(dist[u])) break;
    hecho.add(u);
    for (const e of edges) {
      const v = e.a === u ? e.b : e.b === u ? e.a : null;
      if (v && dist[u] + e.w < dist[v]) { dist[v] = dist[u] + e.w; prev[v] = u; }
    }
  }
  return { dist, prev };
}

// Validación de las respuestas de los juegos interactivos.
function validar(kind, datos, respuesta) {
  const r = String(respuesta || '');
  if (kind === 'lampara') {
    const env = {};
    for (const par of r.split(',')) { const [k, v] = par.split('='); if (['p', 'q', 'r'].includes(k)) env[k] = v === '1' || v === 'V'; }
    if (Object.keys(env).length !== 3) return false;
    if (datos.fijo && env[datos.fijo.v] !== datos.fijo.val) return false;
    return evalF(llaveAF(datos.c), env) === datos.objetivo;
  }
  if (kind === 'pintar') {
    const marcadas = uniq(r.split(',').filter(x => x !== '').map(Number)).sort((a, b) => a - b);
    return marcadas.join(',') === datos.regiones.slice().sort((a, b) => a - b).join(',');
  }
  if (kind === 'camino') {
    const ruta = r.split(',').map(x => x.trim()).filter(Boolean);
    if (ruta[0] !== 'A' || ruta[ruta.length - 1] !== 'F') return false;
    let total = 0;
    for (let i = 1; i < ruta.length; i++) {
      const e = datos.edges.find(x => (x.a === ruta[i - 1] && x.b === ruta[i]) || (x.b === ruta[i - 1] && x.a === ruta[i]));
      if (!e) return false;
      total += e.w;
    }
    return total === datos.min;
  }
  return false;
}
const INTERACTIVOS = ['lampara', 'pintar', 'camino'];

/* =================== Catálogo =================== */
// "unidad" es el número de unidad del programa.
const JUEGOS = [
  { id: 'lampara', unidad: 1, nombre: 'Encendé la lámpara', desc: 'Abrí y cerrá llaves hasta lograr lo que pide el circuito.', gen: juegoLampara, interactivo: true },
  { id: 'clasificar', unidad: 1, nombre: 'Tautología o no', desc: 'Clasificá proposiciones y decidí si dos son equivalentes.', gen: juegoClasificar },
  { id: 'valor', unidad: 1, nombre: 'V o F', desc: 'Dada una asignación, encontrá el valor de verdad.', gen: juegoValorVerdad },
  { id: 'llaves', unidad: 1, nombre: 'Circuito de llaves', desc: 'Leé circuitos en serie y en paralelo como proposiciones.', gen: juegoLlaves },
  { id: 'pintar', unidad: 2, nombre: 'Pintá el Venn', desc: 'Tocá las zonas del diagrama que forman la operación.', gen: juegoPintar, interactivo: true },
  { id: 'venn', unidad: 2, nombre: 'Zona sombreada', desc: 'Identificá la operación que pinta el diagrama de Venn.', gen: juegoVenn },
  { id: 'conjuntos', unidad: 2, nombre: 'Cardinales', desc: 'Operaciones por extensión e inclusión-exclusión.', gen: juegoCardinales },
  { id: 'tabla', unidad: 3, nombre: 'Tabla de operación', desc: 'Neutro, simétricos, conmutatividad y ley de composición interna.', gen: juegoTabla },
  { id: 'compuertas', unidad: 3, nombre: 'Compuertas', desc: 'Leé circuitos digitales: función booleana y salida.', gen: juegoCompuertas },
  { id: 'camino', unidad: 4, nombre: 'Camino mínimo', desc: 'Armá la ruta más corta tocando los vértices, como en Dijkstra.', gen: juegoCamino, interactivo: true },
  { id: 'grafos', unidad: 4, nombre: 'Leé el grafo', desc: 'Grados, número cíclico, árbol maximal y recorridos eulerianos.', gen: juegoGrafos },
  { id: 'arbol', unidad: 4, nombre: 'Recorridos', desc: 'Pre-orden, en-orden y post-orden de árboles rotulados.', gen: juegoArbol },
  { id: 'combinatoria', unidad: 5, nombre: 'Contá bien', desc: 'Permutaciones, arreglos y combinaciones.', gen: juegoCombinatoria },
  { id: 'induccion', unidad: 6, nombre: 'Paso inductivo', desc: 'Caso base y término que se suma al pasar de k a k + 1.', gen: juegoInduccion },
  { id: 'recurrencia', unidad: 7, nombre: 'El que sigue', desc: 'Sucesiones, recurrencias y recursividad.', gen: juegoRecurrencia },
];

function normalizar(kind, s) {
  s = String(s ?? '').trim();
  if (kind === 'number') {
    s = s.replace(/\s/g, '').replace(/^\$/, '').replace(/^\+/, '').replace(/−/g, '-');
    // "1.254,4" o "1254,4" → 1254.4 ; "1.000" → 1000
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : s;
  }
  return s;
}

module.exports = { JUEGOS, normalizar, validar, INTERACTIVOS, _internals: { clasificar, equivalentes, fmt, juegoClasificar, juegoTabla, juegoVenn, firma, EXPR2, EXPR3, tablaCompuertas, exprCompuertas } };
