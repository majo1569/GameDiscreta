/*!
 * aed-avatar · avatares de AED Studio en línea Inkthread · v1.0.0
 * Sin dependencias. Cada avatar es una lista de <path> generada desde
 * un objeto de opciones de menos de 200 bytes.
 */
(function (global) {
const INK = '#231815', PAPEL = '#ffffff', CREMA = '#f6f4f1', ROSA = '#f7a8a8', BOCA = '#9c2430', LENGUA = '#f27e8a', AMARILLO = '#fcda00';
const W = 3; // trazo principal en una caja de 120
const AV = {
  tipo: ['Persona', 'Gatito', 'Perrito', 'Bloque', 'Bichito', 'Robot', 'Búho', 'Rombo', 'Pizarrón', 'Bloque profe'],
  cara: ['Redonda', 'Ovalada', 'Cuadrada'],
  piel: [['Muy clara', '#fde4d3'], ['Clara', '#f6cfb2'], ['Trigueña', '#e2a982'], ['Morena', '#c07d52'], ['Oscura', '#8e5634'], ['Muy oscura', '#5e3820']],
  peinado: ['Corto', 'Flequillo', 'Afro', 'Largo', 'Ondas', 'Coletas', 'Dos rodetes', 'Trenzas', 'Cola de caballo', 'Jopo', 'Puntas', 'Rodete', 'Rapado', 'Cresta', 'Costados', 'Sin pelo'],
  colorPelo: [['Negro', '#231815'], ['Castaño', '#6b4226'], ['Colorado', '#c8501e'], ['Rubio', '#f2c94c'], ['Rojo', '#df0615'], ['Azul', '#004098'], ['Celeste', '#6fa8e8'], ['Rosa', '#f28bb3'], ['Canoso', '#d9d4cd']],
  mirada: ['Normales', 'Contentos', 'Guiño', 'Sorpresa', 'Aburridos', 'Dormidos'],
  ojos: [['Marrones', '#6b4226'], ['Negros', '#231815'], ['Verdes', '#3f8f55'], ['Azules', '#2d6cdf'], ['Miel', '#c08a2a']],
  boca: ['Sonrisa', 'Risa', 'Dientes', 'O', 'Seria', 'Lengua'],
  detalle: ['Nada', 'Pecas', 'Cachetes', 'Pecas y cachetes', 'Barba', 'Bigote', 'Curita'],
  anteojos: ['Sin anteojos', 'Redondos', 'Cuadrados', 'De sol', 'Redondos de color'],
  aros: ['Sin aros', 'Argollas', 'Perlas'],
  cabeza: ['Nada', 'Gorra', 'Gorro de lana', 'Vincha', 'Moño', 'Auriculares', 'Corona', 'Casco de astronauta', 'Casco de moto'],
  ropa: ['Remera', 'Rayada', 'Camisa', 'Buzo'],
  color: [['Azul', '#004098'], ['Rojo', '#df0615'], ['Amarillo', '#fcda00'], ['Tinta', '#231815'], ['Papel', '#ffffff'], ['Celeste', '#8fb6ea'], ['Rosa', '#f4a3c0'], ['Verde', '#5fae7e'], ['Naranja', '#f28c3a'], ['Lila', '#a58bd6']],
  pelajeGato: [['Naranja', '#f28c3a', '#c45f17'], ['Negro', '#2e2826', '#ffffff'], ['Gris', '#a9a6a2', '#6d6965'], ['Blanco', '#ffffff', '#f28c3a'], ['Crema', '#f3dcb5', '#c99a5b'], ['Atigrado', '#c8925a', '#6b4526']],
  manchaGato: ['Lisa', 'Antifaz', 'Mancha', 'Rayas', 'Hocico blanco'],
  pelajePerro: [['Caramelo', '#d99a5a', '#8a5a3b'], ['Marrón', '#8a5a3b', '#4e3020'], ['Negro', '#2e2826', '#c8925a'], ['Blanco', '#ffffff', '#3a302b'], ['Gris', '#a9a6a2', '#5f5a56'], ['Dorado', '#ecbd62', '#b07a2a']],
  orejas: ['Caídas', 'Paradas'],
  manchaPerro: ['Lisa', 'Ojo', 'Frente', 'Hocico oscuro'],
  arriba: ['Nada', 'Brote', 'Antena', 'Corona', 'Moño'],
  panza: ['Sin panza', 'Panza clara'],
  ojosBicho: ['Uno', 'Dos', 'Tres'],
  cuernos: ['Nada', 'Cuernos', 'Antenas', 'Púas'],
  manchas: ['Lisa', 'Lunares'],
  pantalla: [['Verde', '#8ff0a4'], ['Celeste', '#9fd8ff'], ['Amarilla', '#fcda00'], ['Rosa', '#ffb3cf']],
  colorBuho: [['Marrón', '#8a5a3b'], ['Gris', '#8f8a86'], ['Azul', '#004098'], ['Lila', '#a58bd6'], ['Naranja', '#f28c3a'], ['Tinta', '#3a302b']],
  birrete: ['Con birrete', 'Sin birrete'],
  pizarra: [['Verde', '#2f5d4a'], ['Tinta', '#2b2523'], ['Azul', '#123a6b']],
  fondo: [['Papel', '#f6f4f1'], ['Lavado', '#e3ebf7'], ['Resaltador', '#fcda00'], ['Rosa', '#fbd3d0'], ['Menta', '#d9efe0'], ['Lila', '#e6ddf6']]
};
const AV_GRUPOS = {
  Persona: [['Forma de cara', 'cara'], ['Piel', 'piel'], ['Peinado', 'peinado'], ['Color de pelo', 'colorPelo'], ['Mirada', 'mirada'], ['Color de ojos', 'ojos'], ['Boca', 'boca'], ['Detalles', 'detalle'], ['Anteojos', 'anteojos'], ['Aros', 'aros'], ['En la cabeza', 'cabeza'], ['Ropa', 'ropa'], ['Color de ropa y accesorios', 'color'], ['Fondo', 'fondo']],
  Gatito: [['Pelaje', 'pelajeGato'], ['Manchas', 'manchaGato'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Collar', 'color'], ['Fondo', 'fondo']],
  Perrito: [['Pelaje', 'pelajePerro'], ['Orejas', 'orejas'], ['Manchas', 'manchaPerro'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Collar', 'color'], ['Fondo', 'fondo']],
  Bloque: [['Color', 'color'], ['Arriba', 'arriba'], ['Panza', 'panza'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Fondo', 'fondo']],
  Bichito: [['Color', 'color'], ['Ojos', 'ojosBicho'], ['Boca', 'boca'], ['Cabeza', 'cuernos'], ['Manchas', 'manchas'], ['Fondo', 'fondo']],
  Robot: [['Color', 'color'], ['Pantalla', 'pantalla'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Arriba', 'arriba'], ['Fondo', 'fondo']],
  'Búho': [['Plumaje', 'colorBuho'], ['Mirada', 'mirada'], ['Birrete', 'birrete'], ['Fondo', 'fondo']],
  Rombo: [['Color', 'color'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Birrete', 'birrete'], ['Fondo', 'fondo']],
  'Pizarrón': [['Pizarra', 'pizarra'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Fondo', 'fondo']],
  'Bloque profe': [['Color', 'color'], ['Mirada', 'mirada'], ['Boca', 'boca'], ['Birrete', 'birrete'], ['Fondo', 'fondo']]
};
const AV_PROFE = ['Búho', 'Rombo', 'Pizarrón', 'Bloque profe'];
const AV_COLORES = ['piel', 'colorPelo', 'ojos', 'color', 'pelajeGato', 'pelajePerro', 'pantalla', 'colorBuho', 'pizarra', 'fondo'];
const AV_DEF = { tipo: 0, cara: 0, piel: 1, peinado: 0, colorPelo: 1, mirada: 0, ojos: 0, boca: 0, detalle: 0, anteojos: 0, aros: 0, cabeza: 0, ropa: 0, color: 0, pelajeGato: 0, manchaGato: 0, pelajePerro: 0, orejas: 0, manchaPerro: 0, arriba: 1, panza: 1, ojosBicho: 1, cuernos: 0, manchas: 0, pantalla: 0, colorBuho: 0, birrete: 0, pizarra: 0, fondo: 0 };

function circ(cx, cy, r) { return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }
function ell(cx, cy, rx, ry) { return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`; }
function rr(x, y, w, h, r) { return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`; }
// Espeja un path absoluto (M L C Q H V Z) respecto de x = 60.
function mir(d) {
  const t = d.match(/[A-Za-z]|-?\d*\.?\d+/g), out = []; let cmd = '', k = 0;
  for (const x of t) {
    if (/[A-Za-z]/.test(x)) { cmd = x; k = 0; out.push(x); continue; }
    let v = parseFloat(x);
    if (cmd === 'H' || ('MLCQ'.includes(cmd) && k % 2 === 0)) v = 120 - v;
    out.push(v); k++;
  }
  return out.join(' ');
}
function aclarar(hex, t) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = v => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }

function avatar(c) {
  c = { ...AV_DEF, ...c };
  const P = [];
  const add = (d, f, w = W, s = INK) => P.push({ d, f, s, w });
  const par = (d, f, w = W, s = INK) => { add(d, f, w, s); add(mir(d), f, w, s); };
  const col = (k) => AV[k][c[k]][1];
  const nom = (k) => { const o = AV[k][c[k]]; return Array.isArray(o) ? o[0] : o; };
  const brillo = (d) => add(d, 'none', 2.2, PAPEL);
  add('M0 0H120V120H0Z', col('fondo'), 0, 'none');
  const acc = col('color');

  // ojos y bocas compartidos -------------------------------------------------
  const ojos = (xl, xr, y, r, iris, tapa, kawaii) => {
    const m = nom('mirada');
    const uno = (x, modo) => {
      if (modo === 'feliz') { add(`M${x - r} ${y + 1.5}Q${x} ${y - r * 1.3} ${x + r} ${y + 1.5}`, 'none', 2.8); return; }
      if (modo === 'dormido') { add(`M${x - r} ${y - 0.5}Q${x} ${y + r * 1.1} ${x + r} ${y - 0.5}`, 'none', 2.8); return; }
      const rs = modo === 'sorpresa' ? r * 1.2 : r;
      if (kawaii && modo !== 'sorpresa') {
        add(circ(x, y, rs), INK, 0, 'none');
        add(circ(x - rs * 0.32, y - rs * 0.34, rs * 0.36), PAPEL, 0, 'none');
        add(circ(x + rs * 0.34, y + rs * 0.3, rs * 0.16), PAPEL, 0, 'none');
      } else {
        add(circ(x, y, rs), PAPEL, 2.2);
        if (modo === 'sorpresa') add(circ(x, y, rs * 0.32), INK, 0, 'none');
        else { add(circ(x + rs * 0.12, y + rs * 0.12, rs * 0.62), iris, 0, 'none'); add(circ(x + rs * 0.12, y + rs * 0.12, rs * 0.3), INK, 0, 'none'); add(circ(x - rs * 0.12, y - rs * 0.2, rs * 0.17), PAPEL, 0, 'none'); }
      }
      if (modo === 'aburrido') add(`M${x - r - 0.6} ${y}A${r + 0.6} ${r + 0.6} 0 0 1 ${x + r + 0.6} ${y}Z`, tapa, 2.2);
    };
    const map = { Normales: ['n', 'n'], Contentos: ['feliz', 'feliz'], 'Guiño': ['n', 'feliz'], Sorpresa: ['sorpresa', 'sorpresa'], Aburridos: ['aburrido', 'aburrido'], Dormidos: ['dormido', 'dormido'] }[m];
    uno(xl, map[0]); uno(xr, map[1]);
  };
  const boca = (x, y, animal) => {
    const b = nom('boca');
    if (b === 'Sonrisa') add(animal ? `M${x - 6} ${y}Q${x - 3} ${y + 4.5} ${x} ${y}Q${x + 3} ${y + 4.5} ${x + 6} ${y}` : `M${x - 6} ${y}Q${x} ${y + 5.5} ${x + 6} ${y}`, 'none', 2.6);
    if (b === 'Risa') { add(`M${x - 7} ${y - 1}H${x + 7}Q${x + 6.5} ${y + 8} ${x} ${y + 8}Q${x - 6.5} ${y + 8} ${x - 7} ${y - 1}Z`, BOCA, 2.4); add(ell(x, y + 5.6, 3.6, 2), LENGUA, 0, 'none'); }
    if (b === 'Dientes') {
      if (animal) { add(`M${x - 6} ${y}Q${x - 3} ${y + 4.5} ${x} ${y}Q${x + 3} ${y + 4.5} ${x + 6} ${y}`, 'none', 2.6); add(`M${x + 1.5} ${y + 2}L${x + 3} ${y + 6.5}L${x + 4.6} ${y + 2.4}Z`, PAPEL, 1.8); }
      else { add(`M${x - 7.5} ${y - 1}H${x + 7.5}Q${x + 7} ${y + 6.5} ${x} ${y + 6.5}Q${x - 7} ${y + 6.5} ${x - 7.5} ${y - 1}Z`, PAPEL, 2.4); add(`M${x - 7} ${y + 2.2}H${x + 7}M${x - 2.6} ${y - 1}V${y + 2.2}M${x + 2.6} ${y - 1}V${y + 2.2}`, 'none', 1.4); }
    }
    if (b === 'O') add(ell(x, y + 2.5, 2.8, 3.4), BOCA, 2.2);
    if (b === 'Seria') add(`M${x - 4.5} ${y + 1.5}H${x + 4.5}`, 'none', 2.6);
    if (b === 'Lengua') { add(`M${x - 2.8} ${y + 2.2}Q${x - 2.8} ${y + 8.5} ${x} ${y + 8.5}Q${x + 2.8} ${y + 8.5} ${x + 2.8} ${y + 2.2}Z`, LENGUA, 2); add(`M${x - 6} ${y}Q${x} ${y + 5.5} ${x + 6} ${y}`, 'none', 2.6); }
  };
  const mejillas = (xl, xr, y) => { add(ell(xl, y, 4.6, 2.7), ROSA, 0, 'none'); add(ell(xr, y, 4.6, 2.7), ROSA, 0, 'none'); };
  const collar = (y) => { add(`M42 ${y}Q60 ${y + 5} 78 ${y}V${y + 6}Q60 ${y + 11} 42 ${y + 6}Z`, acc, 2.4); add(circ(60, y + 10, 3.6), AMARILLO, 2); };
  const arriba = (y) => {
    const a = nom('arriba');
    if (a === 'Brote') { add(`M60 ${y}Q59 ${y - 7} 61 ${y - 12}`, 'none', 2.6); add(`M61 ${y - 11}C66 ${y - 20} 76 ${y - 18} 76 ${y - 14}C72 ${y - 9} 65 ${y - 9} 61 ${y - 11}Z`, '#5fae7e', 2.4); add(`M60 ${y - 9}C56 ${y - 16} 47 ${y - 15} 46 ${y - 12}C49 ${y - 7} 55 ${y - 7} 60 ${y - 9}Z`, '#7cc48f', 2.4); }
    if (a === 'Antena') { add(`M60 ${y}V${y - 12}`, 'none', 2.8); add(circ(60, y - 15, 4.2), '#df0615', 2.4); brillo(`M58.6 ${y - 16.4}L58.8 ${y - 16.6}`); }
    if (a === 'Corona') { add(`M46 ${y + 2}L45 ${y - 12}L52 ${y - 6}L60 ${y - 16}L68 ${y - 6}L75 ${y - 12}L74 ${y + 2}Z`, AMARILLO, 2.4); add(circ(60, y - 4, 1.8), '#df0615', 0, 'none'); }
    if (a === 'Moño') { add(`M60 ${y - 4}L48 ${y - 11}L48 ${y + 2}Z`, '#df0615', 2.4); add(`M60 ${y - 4}L72 ${y - 11}L72 ${y + 2}Z`, '#df0615', 2.4); add(circ(60, y - 4, 3), '#df0615', 2.4); }
  };

  const tipo = nom('tipo');
  if (tipo === 'Persona') {
    const skin = col('piel'), hair = col('colorPelo'), p = nom('peinado'), cab = nom('cabeza'), d = nom('detalle'), r = nom('ropa');
    const casco = cab === 'Casco de astronauta' || cab === 'Casco de moto';
    const cara = { Redonda: 'M35 60C35 42 46 33 60 33C74 33 85 42 85 60C85 78 74 89 60 89C46 89 35 78 35 60Z', Ovalada: 'M37 58C37 40 47 31 60 31C73 31 83 40 83 58C83 79 72 91 60 91C48 91 37 79 37 58Z', Cuadrada: 'M35 52C35 39 45 32 60 32C75 32 85 39 85 52V70C85 83 74 90 60 90C46 90 35 83 35 70Z' }[nom('cara')];
    if (cab === 'Casco de astronauta') add(circ(60, 62, 45), PAPEL);
    // pelo de atrás
    if (!casco) {
      if (p === 'Flequillo') add('M27 66C25 34 42 24 60 24C78 24 95 34 93 66V88H76V60H44V88H27Z', hair);
      if (p === 'Afro') [[33, 52, 13], [39, 35, 14], [53, 25, 14], [67, 25, 14], [81, 35, 14], [87, 52, 13], [29, 69, 10], [91, 69, 10]].forEach(([x, y, q]) => add(circ(x, y, q), hair));
      if (p === 'Largo') add('M30 60C29 31 44 23 60 23C76 23 91 31 90 60L93 108C86 112 78 109 75 101V70H45V101C42 109 34 112 27 108Z', hair);
      if (p === 'Ondas') add('M28 62C24 34 41 23 60 23C79 23 96 34 92 62C95 72 92 82 86 88C87 79 85 71 81 66H39C35 71 33 79 34 88C28 82 25 72 28 62Z', hair);
      if (p === 'Coletas') { add('M35 48C21 40 9 50 13 66C16 60 25 57 35 61Z', hair); add(mir('M35 48C21 40 9 50 13 66C16 60 25 57 35 61Z'), hair); }
      if (p === 'Dos rodetes') { add(circ(39, 29, 10.5), hair); add(circ(81, 29, 10.5), hair); }
      if (p === 'Trenzas') { [[33, 72], [32, 81], [32, 90]].forEach(([x, y]) => { add(ell(x, y, 5.2, 5), hair, 2.6); add(ell(120 - x, y, 5.2, 5), hair, 2.6); }); add(rr(29, 95, 6, 4, 1.5), AMARILLO, 2); add(rr(85, 95, 6, 4, 1.5), AMARILLO, 2); }
      if (p === 'Cola de caballo') add('M79 37C97 31 106 47 101 66C98 80 92 91 85 98C88 82 90 66 82 51Z', hair);
      if (p === 'Rodete') add(circ(60, 23, 10.5), hair);
    }
    // ropa
    if (r === 'Buzo') add('M35 106C35 93 46 88 60 88C74 88 85 93 85 106Z', acc);
    add('M21 122C23 104 40 96 60 96C80 96 97 104 99 122Z', acc);
    const lineaRopa = acc === '#231815' || acc === '#004098' || acc === '#df0615' ? PAPEL : INK;
    if (r === 'Remera') add('M51 97Q60 104 69 97', 'none', 2.4);
    if (r === 'Rayada') { add('M27 108H93', 'none', 3, lineaRopa === PAPEL ? PAPEL : INK); add('M23 116.5H97', 'none', 3, lineaRopa === PAPEL ? PAPEL : INK); add('M51 97Q60 104 69 97', 'none', 2.4); }
    if (r === 'Camisa') { add('M60 102V122', 'none', 2.2); add('M49 94L57.5 106L60 98Z', PAPEL, 2.2); add('M71 94L62.5 106L60 98Z', PAPEL, 2.2); add(circ(60, 112, 1.2), INK, 0, 'none'); }
    if (r === 'Buzo') { add('M54.5 99L53.5 111M65.5 99L66.5 111', 'none', 2.2); add(circ(53.5, 112, 1.6), PAPEL, 1.6); add(circ(66.5, 112, 1.6), PAPEL, 1.6); }
    add('M53 82V96Q60 101 67 96V82Z', skin);
    if (cab === 'Casco de moto') { add('M27 70C25 37 42 21 60 21C78 21 95 37 93 70V94H27Z', acc); add('M53 21.5Q60 20.6 67 21.5V43Q60 42 53 43Z', PAPEL, 2.2); }
    if (cab !== 'Casco de moto') { add(ell(35, 63, 4.6, 6.2), skin, 2.6); add(ell(85, 63, 4.6, 6.2), skin, 2.6); }
    add(cara, skin);
    if (d === 'Barba') add('M35.5 64C37 82 48 91 60 91C72 91 83 82 84.5 64C80 76 72 81 60 81C48 81 40 76 35.5 64Z', hair, 2.6);
    if (d === 'Cachetes' || d === 'Pecas y cachetes') mejillas(43.5, 76.5, 72);
    if (d === 'Pecas' || d === 'Pecas y cachetes') [[41, 69], [45, 71.5], [40.5, 73.5], [79, 69], [75, 71.5], [79.5, 73.5]].forEach(([x, y]) => add(circ(x, y, 1.05), '#9a5a34', 0, 'none'));
    if (d === 'Curita') { add('M70 72L80 67L82 71L72 76Z', '#f3d2b0', 2); add('M74.5 70.5L77 69.3M75.5 72.5L78 71.3', 'none', 1.2); }
    ojos(50, 70, 62, 5.2, col('ojos'), skin, false);
    const m = nom('mirada');
    if (m !== 'Dormidos' && !(p === 'Flequillo')) {
      const yb = m === 'Sorpresa' ? 51.5 : 54;
      add(`M45.5 ${yb}Q50 ${yb - 2.4} 54.5 ${yb}`, 'none', 2.4); add(`M65.5 ${yb}Q70 ${yb - 2.4} 74.5 ${yb}`, 'none', 2.4);
    }
    add('M61.5 66Q57.5 69.5 61 71.5', 'none', 2.2);
    boca(60, 77, false);
    if (d === 'Bigote') add('M49.5 75Q55 70.5 60 73.5Q65 70.5 70.5 75Q65 77.8 60 75.8Q55 77.8 49.5 75Z', hair, 2);
    // pelo de adelante
    if (!casco) {
      if (p === 'Corto' || p === 'Coletas') { add('M34 61C30 36 44 26 61 27C78 28 90 38 86 61C83 50 78 45 70 44C62 49 48 49 40 45C37 49 35 55 34 61Z', hair); brillo('M68 31.5Q75 32.5 79 37.5'); }
      if (p === 'Flequillo') { add('M34 57C33 37 45 28 60 28C75 28 87 37 86 57Z', hair); brillo('M66 32Q74 33 78 38'); }
      if (p === 'Afro') { [[42, 41, 7.5], [53, 36.5, 8], [65, 36.5, 8], [77, 41, 7.5]].forEach(([x, y, q]) => add(circ(x, y, q), hair, 2.6)); brillo('M64 22Q70 22 73 26'); }
      if (p === 'Largo' || p === 'Trenzas') { add('M35 66C33 42 44 30 60 30C76 30 87 42 85 66C82 52 74 41 60 35C46 41 38 52 35 66Z', hair); brillo('M44 37Q49 33 54 32.5'); }
      if (p === 'Ondas') { add('M35 61C34 38 46 28 62 28C78 28 88 39 85 57C80 46 70 40 56 42C46 46 39 52 35 61Z', hair); brillo('M68 32Q75 34 79 39'); }
      if (p === 'Dos rodetes') { add('M34 58C33 38 45 29 60 29C75 29 87 38 86 58C82 49 76 45 68 44L60 48L52 44C44 45 38 49 34 58Z', hair); add(rr(34, 35, 8, 3.6, 1.5), AMARILLO, 1.8); add(rr(78, 35, 8, 3.6, 1.5), AMARILLO, 1.8); brillo('M35 24Q38 21 42 21'); }
      if (p === 'Cola de caballo') { add('M34 60C32 38 46 28 62 28C78 28 88 40 86 58C80 46 70 41 58 41C48 41 40 48 34 60Z', hair); add(ell(82, 39, 3.2, 4.2), acc, 2); brillo('M52 32Q58 30.5 63 31'); }
      if (p === 'Jopo') { add('M33 57C28 32 44 16 67 18C84 19 94 29 91 41C87 36 81 35 77 38C70 45 52 47 40 44C37 48 35 52 33 57Z', hair); brillo('M58 22Q68 20 76 23'); brillo('M80 27Q84 29 86 32'); }
      if (p === 'Puntas') { add('M34 59C30 45 32 35 37 31L33 19L45 25L49 11L57 22L65 10L70 22L80 14L80 27L91 25L85 36C89 44 88 52 86 59C82 49 76 45 68 45C60 49 48 49 40 45C37 49 35 53 34 59Z', hair); brillo('M62 17L66 22'); }
      if (p === 'Rodete') { add('M34 57C33 37 46 28 60 28C74 28 87 37 86 57C80 45 72 39 60 39C48 39 40 45 34 57Z', hair); add(rr(53, 30, 14, 4, 1.6), acc, 1.8); brillo('M56 18Q60 16 64 17.5'); }
      if (p === 'Rapado') { add('M36.5 51C37.5 36 48 30.5 60 30.5C72 30.5 82.5 36 83.5 51C78 42 70 38.5 60 38.5C50 38.5 42 42 36.5 51Z', hair, 2.4); }
      if (p === 'Cresta') { add('M52 42C50 30 48 20 46 12C52 14 55 17 57 21C58 15 60 10 63 6C64 12 66 17 66 21C69 18 72 16 76 15C72 24 70 33 68 42Z', hair); brillo('M60 13L59 19'); }
      if (p === 'Costados') { par('M35.5 60C31 52 32.5 45 38 43.5C40.5 48 40.5 54 37.5 61Z', hair, 2.4); brillo('M66 37Q72 37.5 75 41'); }
      if (p === 'Sin pelo') brillo('M66 37Q72 37.5 75 41');
    }
    // en la cabeza
    if (cab === 'Gorra') { add('M34 49C34 28 46 20 60 20C74 20 86 28 86 49Z', acc); add('M31 47H89Q92 53 86 55H34Q28 53 31 47Z', acc); add(circ(60, 20.5, 2.6), acc, 2); add('M60 23V47', 'none', 1.6); }
    if (cab === 'Gorro de lana') { add('M32 51C32 25 46 16 60 16C74 16 88 25 88 51Z', acc); add(rr(29, 43, 62, 12, 3), acc); add('M37 45V53M45 45V53M53 45V53M61 45V53M69 45V53M77 45V53M85 45V53', 'none', 1.4); add(circ(60, 13, 6.5), PAPEL); }
    if (cab === 'Vincha') { add('M35 47Q60 25 85 47', 'none', 8.5); add('M35 47Q60 25 85 47', 'none', 4.5, acc); }
    if (cab === 'Moño') { add('M44 35L32 27L33 43Z', acc, 2.4); add('M44 35L56 28L54 43Z', acc, 2.4); add(circ(44, 35.5, 3.2), acc, 2.4); }
    if (cab === 'Auriculares') { add('M30 62C30 19 90 19 90 62', 'none', 5.5); add('M30 62C30 19 90 19 90 62', 'none', 2.5, acc); add(rr(23, 53, 11, 20, 4), acc); add(rr(86, 53, 11, 20, 4), acc); }
    if (cab === 'Corona') { add('M42 36L40 18L49 27L60 13L71 27L80 18L78 36Z', AMARILLO, 2.6); add(circ(60, 27, 2), '#df0615', 0, 'none'); add(circ(49, 31, 1.6), '#004098', 0, 'none'); add(circ(71, 31, 1.6), '#004098', 0, 'none'); }
    // anteojos
    const a = nom('anteojos');
    if (a === 'Redondos' || a === 'Redondos de color') {
      const f = a === 'Redondos de color' ? '#6fa8e8' : 'none';
      add(circ(50, 62, 8.5), f, 2.6); add(circ(70, 62, 8.5), f, 2.6); add('M58.5 62H61.5M41.5 61L35.5 59M78.5 61L84.5 59', 'none', 2.6);
      if (f !== 'none') { brillo('M45.5 59Q47 56.5 49.5 56'); brillo('M65.5 59Q67 56.5 69.5 56'); }
    }
    if (a === 'Cuadrados') { add(rr(41, 55.5, 17.5, 13, 3), 'none', 2.6); add(rr(61.5, 55.5, 17.5, 13, 3), 'none', 2.6); add('M58.5 61H61.5M41 60L35.5 58M79 60L84.5 58', 'none', 2.6); }
    if (a === 'De sol') { add('M40.5 56H58.5V62Q58.5 69 49.5 69Q40.5 69 40.5 62Z', INK, 2.4); add('M61.5 56H79.5V62Q79.5 69 70.5 69Q61.5 69 61.5 62Z', INK, 2.4); add('M58.5 58.5H61.5M40.5 58L35.5 57M79.5 58L84.5 57', 'none', 2.6); brillo('M44 59.5H48'); brillo('M65 59.5H69'); }
    const ar = nom('aros');
    if (ar === 'Argollas' && cab !== 'Casco de moto') { add(circ(35, 72.5, 3.2), 'none', 2.6, INK); add(circ(35, 72.5, 3.2), 'none', 1.2, AMARILLO); add(circ(85, 72.5, 3.2), 'none', 2.6, INK); add(circ(85, 72.5, 3.2), 'none', 1.2, AMARILLO); }
    if (ar === 'Perlas' && cab !== 'Casco de moto') { add(circ(35, 71, 2.2), PAPEL, 1.8); add(circ(85, 71, 2.2), PAPEL, 1.8); }
    if (cab === 'Casco de astronauta') { add(circ(60, 62, 36), 'none', 4.5, acc); add(circ(60, 62, 36), 'none', W); add(circ(60, 62, 45), 'none', W); add('M33 45Q40 33 52 29', 'none', 3.2, PAPEL); add(rr(92, 56, 7, 14, 2.5), acc, 2.4); add(rr(21, 56, 7, 14, 2.5), acc, 2.4); }
  }

  if (tipo === 'Gatito') {
    const [, f, spot] = AV.pelajeGato[c.pelajeGato], m = nom('manchaGato');
    add('M38 122C38 104 46 97 60 97C74 97 82 104 82 122Z', f);
    add('M47 112Q47 108 52 108H54Q58 108 58 112V122H47Z', f, 2.4); add(mir('M47 112Q47 108 52 108H54Q58 108 58 112V122H47Z'), f, 2.4);
    collar(93);
    par('M31 58L28 25Q29 22 32 23.5L55 38Z', f);
    if (m === 'Mancha') add('M89 58L92 25Q91 22 88 23.5L65 38Z', spot);
    par('M35 47L34 31L47 40Z', ROSA, 0, 'none');
    add('M27 67C27 46 41 35 60 35C79 35 93 46 93 67C93 85 79 95 60 95C41 95 27 85 27 67Z', f);
    if (m === 'Mancha') add('M66 36C80 37 91 46 92.5 62C84 62 74 56 70 48C68 43 67 39 66 36Z', spot, 0, 'none');
    if (m === 'Antifaz') add('M33 64C35 55 46 53 53 60H67C74 53 85 55 87 64C85 74 74 76 68 70H52C46 76 35 74 33 64Z', spot, 0, 'none');
    if (m === 'Rayas') add('M52 37L54 45M60 36V46M68 37L66 45M28.5 66H36M28.5 72L35 71M91.5 66H84M91.5 72L85 71', 'none', 3, spot);
    if (m === 'Hocico blanco') add('M45 80C45 72 52 69 60 72C68 69 75 72 75 80C75 88 68 92 60 92C52 92 45 88 45 80Z', m === 'Hocico blanco' && f === PAPEL ? CREMA : PAPEL, 0, 'none');
    add('M27 67C27 46 41 35 60 35C79 35 93 46 93 67C93 85 79 95 60 95C41 95 27 85 27 67Z', 'none');
    mejillas(39, 81, 76);
    ojos(46, 74, 66, 6, INK, f, true);
    add('M56.5 72.5H63.5L60 76.5Z', ROSA, 2);
    boca(60, 77.5, true);
    par('M38 73L21 71M38 78L22 81', 'none', 2);
  }

  if (tipo === 'Perrito') {
    const [, f, spot] = AV.pelajePerro[c.pelajePerro], m = nom('manchaPerro'), caidas = nom('orejas') === 'Caídas';
    add('M38 122C38 104 46 97 60 97C74 97 82 104 82 122Z', f);
    add('M47 112Q47 108 52 108H54Q58 108 58 112V122H47Z', f, 2.4); add(mir('M47 112Q47 108 52 108H54Q58 108 58 112V122H47Z'), f, 2.4);
    collar(93);
    if (!caidas) par('M38 47C30 36 30 23 35 17Q37 15 39 17C47 23 53 30 55 37Z', spot);
    add('M31 63C31 45 43 35 60 35C77 35 89 45 89 63C89 83 77 95 60 95C43 95 31 83 31 63Z', f);
    if (m === 'Ojo') add(ell(47, 61, 10, 9.5), spot, 0, 'none');
    if (m === 'Frente') add('M55 36Q60 35 65 36L63 62H57Z', f === PAPEL ? CREMA : PAPEL, 0, 'none');
    add('M31 63C31 45 43 35 60 35C77 35 89 45 89 63C89 83 77 95 60 95C43 95 31 83 31 63Z', 'none');
    if (caidas) par('M36 40C23 39 15 58 20 76C23 85 34 81 38 67Z', spot);
    add(ell(60, 79, 14, 10), m === 'Hocico oscuro' ? spot : CREMA, 2.6);
    mejillas(40, 80, 75);
    ojos(47, 73, 61, 5.4, INK, f, true);
    add(ell(60, 73.5, 5.4, 3.8), INK, 0, 'none'); brillo('M57.8 72.6H59.4');
    add('M60 77.3V80', 'none', 2.2);
    boca(60, 80, true);
  }

  if (tipo === 'Bloque') {
    const f = col('color'), claro = aclarar(f, 0.55);
    add('M36 112Q36 106 42 106H48Q52 106 52 112V115H36Z', f, 2.6); add(mir('M36 112Q36 106 42 106H48Q52 106 52 112V115H36Z'), f, 2.6);
    arriba(31);
    add(rr(24, 30, 72, 80, 16), f);
    if (nom('panza') === 'Panza clara') add('M40 110V96Q40 86 60 86Q80 86 80 96V110Z', claro, 2.6);
    add(rr(24, 30, 72, 80, 16), 'none');
    add('M33 52V45Q33 39 39 39', 'none', 3.4, PAPEL);
    mejillas(36, 84, 72);
    ojos(45, 75, 62, 6.3, INK, f, true);
    boca(60, 72, false);
  }

  if (tipo === 'Bichito') {
    const f = col('color'), osc = '#231815', cu = nom('cuernos');
    if (cu === 'Antenas') { add('M48 42L41 18M72 42L79 18', 'none', 3); add(circ(41, 16, 5), AMARILLO, 2.6); add(circ(79, 16, 5), AMARILLO, 2.6); }
    if (cu === 'Púas') { add('M37 56L39 36L50 46Z', AMARILLO, 2.6); add('M51 43L60 25L69 43Z', AMARILLO, 2.6); add('M70 46L81 36L83 56Z', AMARILLO, 2.6); }
    if (cu === 'Cuernos') { par('M36 58L27 27Q28 25 30 26L51 44Z', CREMA, 2.6); }
    par('M30 104Q20 100 18 90', 'none', W);
    add('M22 121C20 76 34 39 60 39C86 39 100 76 98 121Z', f);
    if (nom('manchas') === 'Lunares') { [[34, 92, 4], [82, 98, 5], [88, 80, 3], [30, 76, 2.6], [45, 108, 3]].forEach(([x, y, q]) => add(circ(x, y, q), aclarar(f, 0.4), 0, 'none')); }
    add('M36 60Q38 50 45 46', 'none', 3.2, PAPEL);
    const n = nom('ojosBicho'), mi = nom('mirada');
    const ojo = (x, y, r) => {
      if (mi === 'Contentos' || mi === 'Dormidos') { add(mi === 'Contentos' ? `M${x - r} ${y + 2}Q${x} ${y - r * 1.2} ${x + r} ${y + 2}` : `M${x - r} ${y - 1}Q${x} ${y + r} ${x + r} ${y - 1}`, 'none', 3); return; }
      add(circ(x, y, r), PAPEL, 2.6); add(circ(x + r * 0.15, y + r * 0.15, r * 0.45), osc, 0, 'none'); add(circ(x + r * 0.32, y - r * 0.08, r * 0.15), PAPEL, 0, 'none');
      if (mi === 'Aburridos') add(`M${x - r - 0.5} ${y}A${r + 0.5} ${r + 0.5} 0 0 1 ${x + r + 0.5} ${y}Z`, f, 2.6);
    };
    if (n === 'Uno') ojo(60, 66, 13);
    if (n === 'Dos') { ojo(47, 66, 9.5); ojo(73, 66, 9.5); }
    if (n === 'Tres') { ojo(42, 69, 8); ojo(60, 57, 8.5); ojo(78, 69, 8); }
    const b = nom('boca');
    if (b === 'Sonrisa') add('M45 89Q60 101 75 89', 'none', 3);
    if (b === 'Risa') { add('M43 87H77Q75 104 60 104Q45 104 43 87Z', BOCA, 2.6); add(ell(60, 99, 7, 3.4), LENGUA, 0, 'none'); }
    if (b === 'Dientes') { add('M42 87Q60 107 78 87Z', INK, 2.6); add('M47 88.5L50.5 95L54 90Z', PAPEL, 0, 'none'); add('M57 90.5L60 97L63 90.5Z', PAPEL, 0, 'none'); add('M66 90L69.5 95L73 88.5Z', PAPEL, 0, 'none'); }
    if (b === 'O') add(ell(60, 94, 6, 7.5), BOCA, 2.6);
    if (b === 'Seria') add('M50 93H70', 'none', 3);
    if (b === 'Lengua') { add('M55 92Q55 104 60 104Q65 104 65 92Z', LENGUA, 2.4); add('M45 89Q60 101 75 89', 'none', 3); }
  }

  if (tipo === 'Robot') {
    const f = col('color'), luz = col('pantalla');
    add('M30 122V110Q30 104 36 104H84Q90 104 90 110V122Z', f);
    add(circ(60, 113, 3.4), luz, 2.2);
    add('M52 96V104H68V96Z', '#a9a6a2', 2.6);
    arriba(28);
    add(rr(18, 54, 8, 18, 3), '#a9a6a2', 2.6); add(rr(94, 54, 8, 18, 3), '#a9a6a2', 2.6);
    add(rr(22, 28, 76, 70, 14), f);
    add(rr(31, 37, 58, 50, 9), '#231815', 2.6);
    add('M36 44Q36 41 40 41', 'none', 2.4, '#5a504b');
    const m = nom('mirada'), px = (x, y) => {
      if (m === 'Contentos' || (m === 'Guiño' && x > 60)) add(`M${x - 6} ${y + 3}L${x} ${y - 3}L${x + 6} ${y + 3}`, 'none', 3.4, luz);
      else if (m === 'Dormidos') add(`M${x - 6} ${y}H${x + 6}`, 'none', 3.4, luz);
      else if (m === 'Aburridos') add(rr(x - 6, y, 12, 4, 1), luz, 0, 'none');
      else if (m === 'Sorpresa') add(rr(x - 6, y - 6, 12, 12, 2), luz, 0, 'none');
      else add(rr(x - 4.5, y - 4.5, 9, 9, 1.5), luz, 0, 'none');
    };
    px(47, 58); px(73, 58);
    const b = nom('boca');
    if (b === 'Sonrisa' || b === 'Lengua') add('M48 71L52 75H68L72 71', 'none', 3.4, luz);
    if (b === 'Risa' || b === 'Dientes') add(rr(48, 70, 24, 8, 2), luz, 0, 'none');
    if (b === 'O') add(rr(56, 69, 8, 9, 2), luz, 0, 'none');
    if (b === 'Seria') add('M50 74H70', 'none', 3.4, luz);
    if (b === 'Lengua') add(rr(56, 75, 8, 6, 2), LENGUA, 0, 'none');
  }

  const birrete = (y) => {
    if (nom('birrete') !== 'Con birrete') return;
    add(`M46 ${y + 3}V${y + 11}Q60 ${y + 17} 74 ${y + 11}V${y + 3}`, INK, 2.4);
    add(`M33 ${y}L60 ${y - 10}L87 ${y}L60 ${y + 10}Z`, INK, 2.4);
    add(`M60 ${y}L80 ${y + 5}V${y + 16}`, 'none', 2.4, AMARILLO); add(circ(80, y + 18, 2.4), AMARILLO, 0, 'none');
  };
  if (tipo === 'Búho') {
    const f = col('colorBuho'), claro = aclarar(f, 0.6);
    par('M37 54L30 30Q31 28 33 29L50 44Z', f);
    add('M27 121C23 82 32 41 60 39C88 41 97 82 93 121Z', f);
    add(ell(60, 101, 20, 16), claro, 2.6);
    add('M51 96l3.5 3.5 3.5-3.5M62 96l3.5 3.5 3.5-3.5M56.5 105l3.5 3.5 3.5-3.5', 'none', 1.8);
    par('M29 84Q19 98 31 113', 'none', W);
    add(circ(46, 65, 13), CREMA, 2.6); add(circ(74, 65, 13), CREMA, 2.6);
    ojos(46, 74, 65, 6.4, INK, CREMA, true);
    add('M55 75H65L60 83Z', AMARILLO, 2.4);
    birrete(34);
  }
  if (tipo === 'Rombo') {
    const f = col('color');
    add('M21 66H8M12 61.5L7.5 66L12 70.5M99 66H112M108 61.5L112.5 66L108 70.5M60 108V120', 'none', 2.6);
    add('M3 48L6.5 57L10 48', 'none', 2.4); add('M110 48V57M110 48H115.5M110 52.5H114', 'none', 2.4);
    add('M60 24L99 66L60 108L21 66Z', f, W);
    add('M36 60L50 45', 'none', 3.2, PAPEL);
    mejillas(41, 79, 73);
    ojos(50, 70, 63, 5.6, INK, f, true);
    boca(60, 75, false);
    birrete(23);
  }
  if (tipo === 'Pizarrón') {
    const b = col('pizarra'), madera = '#c8925a', tiza = '#f3f1ea';
    add('M42 96L31 121M78 96L89 121', 'none', 4.5); add('M42 96L31 121M78 96L89 121', 'none', 2, madera);
    add(rr(14, 25, 92, 74, 7), madera);
    add(rr(22, 33, 76, 58, 3), b, 2.4);
    add('M29 41H49M29 46.5H42M75 42L85 42M81 38.5L85 42L81 45.5', 'none', 1.8, tiza);
    const m = nom('mirada'), ojo = (x, y, gu) => {
      if (m === 'Contentos' || (m === 'Guiño' && gu)) add(`M${x - 5} ${y + 2}Q${x} ${y - 5} ${x + 5} ${y + 2}`, 'none', 2.8, tiza);
      else if (m === 'Dormidos') add(`M${x - 5} ${y - 1}Q${x} ${y + 5} ${x + 5} ${y - 1}`, 'none', 2.8, tiza);
      else if (m === 'Aburridos') add(`M${x - 5} ${y}H${x + 5}`, 'none', 3, tiza);
      else add(circ(x, y, m === 'Sorpresa' ? 4.6 : 3.4), tiza, 0, 'none');
    };
    ojo(48, 60, false); ojo(72, 60, true);
    const bo = nom('boca');
    if (bo === 'Sonrisa' || bo === 'Lengua' || bo === 'Risa') add('M50 71Q60 80 70 71', 'none', 2.8, tiza);
    if (bo === 'Risa') add('M50 71H70', 'none', 2.8, tiza);
    if (bo === 'Lengua') add('M57 76Q57 82 60 82Q63 82 63 76', 'none', 2.4, tiza);
    if (bo === 'Dientes') { add(rr(50, 70, 20, 7, 2), 'none', 2.4, tiza); add('M56.5 70V77M63.5 70V77', 'none', 1.6, tiza); }
    if (bo === 'O') add(circ(60, 74, 3.6), 'none', 2.6, tiza);
    if (bo === 'Seria') add('M53 74H67', 'none', 2.8, tiza);
    add(rr(20, 91, 80, 6, 2), madera, 2.4);
    add(rr(66, 88, 12, 4, 1.5), tiza, 1.8);
  }
  if (tipo === 'Bloque profe') {
    const f = col('color');
    add('M36 112Q36 106 42 106H48Q52 106 52 112V115H36Z', f, 2.6); add(mir('M36 112Q36 106 42 106H48Q52 106 52 112V115H36Z'), f, 2.6);
    add('M88 92L112 66', 'none', 5.5); add('M88 92L112 66', 'none', 2.6, '#c8925a'); add(circ(112.5, 65.5, 3), '#df0615', 2);
    add(rr(24, 32, 72, 78, 16), f);
    add('M33 54V47Q33 41 39 41', 'none', 3.4, PAPEL);
    mejillas(36, 84, 75);
    ojos(45, 75, 64, 5.6, INK, f, true);
    add(circ(45, 64, 9), 'none', 2.6); add(circ(75, 64, 9), 'none', 2.6); add('M54 64H66', 'none', 2.6);
    boca(60, 77, false);
    add(ell(98, 89, 5, 4.5), f, 2.6);
    birrete(31);
  }
  return P;
}
function avatarDesc(c) {
  c = { ...AV_DEF, ...c };
  const nom = (k) => { const o = AV[k][c[k]]; return (Array.isArray(o) ? o[0] : o).toLowerCase(); };
  const t = AV.tipo[c.tipo];
  if (t === 'Persona') return `Avatar: persona con peinado ${nom('peinado')}, ojos ${nom('mirada')}, ${nom('anteojos')}, ${nom('cabeza') === 'nada' ? 'sin nada en la cabeza' : nom('cabeza')}`;
  if (t === 'Gatito') return `Avatar: gatito ${nom('pelajeGato')}, ${nom('manchaGato')}`;
  if (t === 'Perrito') return `Avatar: perrito ${nom('pelajePerro')}, orejas ${nom('orejas')}`;
  if (t === 'Bloque') return `Avatar: bloque ${nom('color')} con ${nom('arriba')} arriba`;
  if (t === 'Bichito') return `Avatar: bichito ${nom('color')}, ${nom('ojosBicho')} ojo(s)`;
  if (t === 'Robot') return `Avatar: robot ${nom('color')} con pantalla ${nom('pantalla')}`;
  return `Avatar de profe: ${t.toLowerCase()}`;
}
function avatarSvg(c, size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">` + avatar(c).map(p => `<path d="${p.d}" fill="${p.f}" stroke="${p.s}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"></path>`).join('') + '</svg>';
}

// Normaliza una configuración guardada: completa lo que falta, recorta índices
// fuera de rango y no deja usar avatares de profe a quien no lo es.
// Usala también en el servidor antes de guardar.
function normalizarAvatar(c, rol = 'estudiante') {
  const out = { ...AV_DEF };
  for (const k of Object.keys(AV_DEF)) {
    const v = Number(c && c[k]);
    if (Number.isInteger(v) && v >= 0 && v < AV[k].length) out[k] = v;
  }
  if (rol !== 'profe' && AV_PROFE.includes(AV.tipo[out.tipo])) out.tipo = 0;
  return out;
}
function tiposPara(rol = 'estudiante') {
  return AV.tipo.map((t, i) => ({ t, i })).filter(x => rol === 'profe' || !AV_PROFE.includes(x.t));
}

// Código compacto para guardar: "a1:" + un carácter base 36 por opción, en el
// orden de AV_DEF (unos 32 caracteres). Las opciones nuevas se agregan siempre al final.
const CLAVES = Object.keys(AV_DEF);
function avatarACodigo(c) { const n = normalizarAvatar(c, 'profe'); return 'a1:' + CLAVES.map(k => n[k].toString(36)).join(''); }
function codigoAAvatar(s, rol = 'estudiante') {
  const m = /^a1:([0-9a-z]+)$/.exec(String(s || '')); if (!m) return normalizarAvatar({}, rol);
  const c = {}; CLAVES.forEach((k, i) => { if (i < m[1].length) c[k] = parseInt(m[1][i], 36); });
  return normalizarAvatar(c, rol);
}

global.AEDAvatar = { AV, AV_DEF, AV_GRUPOS, AV_COLORES, AV_PROFE, avatar, avatarSvg, avatarDesc, normalizarAvatar, tiposPara, avatarACodigo, codigoAAvatar };
if (typeof module !== "undefined") module.exports = global.AEDAvatar;
})(typeof window !== "undefined" ? window : globalThis);
