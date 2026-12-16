/* Game Discreta — dibujos: insignias, avatares y visualizaciones de los juegos
   (grafos, diagramas de Venn, circuitos de llaves, compuertas, tablas y árboles). */
(function () {
'use strict';

const escV = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let idVisual = 0;

/* ---------- Expresiones con complemento como barra superior ----------
   "~A" y "~(A ∪ B)" se dibujan con una línea arriba, como en la guía. */
function fmtExpr(s) {
  s = String(s ?? '');
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '~' && s[i + 1] === '(') {
      let d = 0, j = i + 1;
      for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) break; }
      out += `<span class="ov">${fmtExpr(s.slice(i + 2, j))}</span>`;
      i = j + 1;
    } else if (c === '~' && i + 1 < s.length) {
      out += `<span class="ov">${escV(s[i + 1])}</span>`;
      i += 2;
    } else if ('∪∩△'.includes(c)) { out += `<span class="op">${c}</span>`; i++; }
    else { out += escV(c); i++; }
  }
  return out;
}
// Texto para lectores de pantalla: "~A" → "complemento de A".
const exprLeida = s => String(s ?? '').replace(/~\(/g, 'complemento de (').replace(/~/g, 'no ');

/* ---------- Insignias: dibujos de 48 × 48 ----------
   .ln = línea de tinta, .ac = relleno resaltador, .bl = relleno blanco. */
const ICONOS = {
  llaves: '<path class="ln" d="M3 24H9M9 15V33M9 15H16M32 15H39M9 33H16M32 33H39M39 15V33M39 24H45"/><rect class="ac" x="16" y="10" width="16" height="10" rx="2"/><rect class="bl" x="16" y="28" width="16" height="10" rx="2"/><circle class="ac" cx="3.5" cy="24" r="2.5"/><circle class="ac" cx="44.5" cy="24" r="2.5"/>',
  venn: '<circle class="ac op" cx="18" cy="19" r="11"/><circle class="ac op" cx="30" cy="19" r="11"/><circle class="ac op" cx="24" cy="30" r="11"/><circle class="ln" cx="18" cy="19" r="11"/><circle class="ln" cx="30" cy="19" r="11"/><circle class="ln" cx="24" cy="30" r="11"/>',
  tabla: '<rect class="ac" x="7" y="7" width="34" height="34" rx="2"/><rect class="bl" x="16" y="16" width="25" height="25" style="stroke:none"/><path class="ln" d="M7 16H41M7 25H41M7 34H41M16 7V41M25 7V41M34 7V41"/><rect class="ln" x="7" y="7" width="34" height="34" rx="2"/>',
  compuerta: '<path class="ln" d="M3 17H14M3 31H14M36 24H45"/><path class="ac" d="M14 11H23A13 13 0 0 1 23 37H14Z"/><circle class="ac" cx="3.5" cy="17" r="2.5"/><circle class="ac" cx="3.5" cy="31" r="2.5"/>',
  grafo: '<path class="ln" d="M10 14L24 8L38 16L34 36L14 36ZM24 8L24 24L14 36M24 24L38 16"/><circle class="ac" cx="10" cy="14" r="4"/><circle class="ac" cx="24" cy="8" r="4"/><circle class="ac" cx="38" cy="16" r="4"/><circle class="ac" cx="34" cy="36" r="4"/><circle class="ac" cx="14" cy="36" r="4"/><circle class="bl" cx="24" cy="24" r="4"/>',
  dijkstra: '<path class="ln fino" d="M8 36L20 12L40 14M20 12L28 30M8 36L28 30"/><path class="ruta" d="M8 36L28 30L40 14"/><circle class="ac" cx="8" cy="36" r="4.5"/><circle class="bl" cx="20" cy="12" r="4"/><circle class="ac" cx="28" cy="30" r="4"/><circle class="ac" cx="40" cy="14" r="4.5"/>',
  conteo: '<circle class="ac" cx="11" cy="30" r="6"/><circle class="bl" cx="24" cy="30" r="6"/><circle class="ac" cx="37" cy="30" r="6"/><path class="ln" d="M11 20Q24 6 37 20M33 18L37 20L37 15"/>',
  domino: '<rect class="ac" x="10" y="16" width="8" height="21" rx="1.5" transform="rotate(-30 14 37)"/><rect class="ac" x="21" y="15" width="8" height="22" rx="1.5" transform="rotate(-15 25 37)"/><rect class="bl" x="33" y="14" width="8" height="23" rx="1.5"/><path class="ln" d="M4 39H44"/>',
  recurrencia: '<path class="ln" d="M10 34Q24 10 37 30M33 28L37 30.5L38 26M15 36H31M28 33L32 36L28 39"/><circle class="ac" cx="8" cy="36" r="4.5"/><circle class="ac" cx="22" cy="36" r="4.5"/><circle class="bl" cx="38" cy="36" r="4.5"/>',
  nivel1: '<path class="ac" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><path class="ln" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><text x="24" y="31" class="num">I</text>',
  nivel2: '<path class="ac" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><path class="ln" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><text x="24" y="31" class="num">II</text>',
  nivel3: '<path class="ac" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><path class="ln" d="M24 4L41 10V24C41 34 33 41 24 44C15 41 7 34 7 24V10Z"/><text x="24" y="31" class="num">III</text>',
  fila: '<rect class="bl" x="5" y="12" width="38" height="24" rx="2"/><rect class="ac" x="31" y="24" width="12" height="12"/><path class="ln" d="M5 24H43M17 12V36M31 12V36"/><rect class="ln" x="5" y="12" width="38" height="24" rx="2"/><text x="37" y="33.5" class="num chico">V</text>',
  camino5: '<path class="ln" d="M6 32L15 18L24 32L33 18L42 32"/><circle class="ac" cx="6" cy="32" r="3.8"/><circle class="ac" cx="15" cy="18" r="3.8"/><circle class="ac" cx="24" cy="32" r="3.8"/><circle class="ac" cx="33" cy="18" r="3.8"/><circle class="ac" cx="42" cy="32" r="3.8"/>',
  hamilton: '<path class="ln fino" d="M24 6L40 15V33L24 42L8 33V15Z"/><path class="ruta" d="M8 15L24 6L40 15L40 33L24 42L8 33"/><circle class="ac" cx="24" cy="6" r="3.6"/><circle class="ac" cx="40" cy="15" r="3.6"/><circle class="ac" cx="40" cy="33" r="3.6"/><circle class="ac" cx="24" cy="42" r="3.6"/><circle class="ac" cx="8" cy="33" r="3.6"/><circle class="ac" cx="8" cy="15" r="3.6"/>',
  k5: '<path class="ln fino" d="M24 6L41 19L35 40L13 40L7 19ZM24 6L35 40L7 19L41 19L13 40Z"/><circle class="ac" cx="24" cy="6" r="3.8"/><circle class="ac" cx="41" cy="19" r="3.8"/><circle class="ac" cx="35" cy="40" r="3.8"/><circle class="ac" cx="13" cy="40" r="3.8"/><circle class="ac" cx="7" cy="19" r="3.8"/>',
  euler: '<path class="ln" d="M12 40V20L24 8L36 20V40ZM12 20H36M12 20L36 40M36 20L12 40"/><circle class="ac" cx="12" cy="40" r="3.5"/><circle class="ac" cx="36" cy="40" r="3.5"/><circle class="bl" cx="12" cy="20" r="3.5"/><circle class="bl" cx="36" cy="20" r="3.5"/><circle class="bl" cx="24" cy="8" r="3.5"/>',
  ciclo: '<path class="ln" d="M20 12A14 14 0 0 1 37 26M34 34A14 14 0 0 1 14 34M11 28A14 14 0 0 1 16 14"/><path class="ln" d="M35 21L37 26L41 22M18 37L14 34L17 30M14 17L16 14L12 12"/><circle class="ac" cx="24" cy="10" r="4"/><circle class="ac" cx="37" cy="31" r="4"/><circle class="ac" cx="11" cy="31" r="4"/>',
  ciclo3: '<path class="ln" d="M14 10H34L38 34H10Z"/><path class="ln" d="M29 7L34 10L29 13M38 29L38 34L34 31M15 37L10 34L14 30"/><circle class="ac" cx="14" cy="10" r="4"/><circle class="ac" cx="34" cy="10" r="4"/><circle class="ac" cx="38" cy="34" r="4"/><circle class="ac" cx="10" cy="34" r="4"/>',
  raiz: '<path class="ln" d="M24 12L12 28M24 12L36 28M12 28L7 40M12 28L17 40M36 28L36 40"/><circle class="ac grande" cx="24" cy="11" r="6"/><circle class="bl" cx="12" cy="28" r="4"/><circle class="bl" cx="36" cy="28" r="4"/><circle class="bl" cx="7" cy="40" r="3"/><circle class="bl" cx="17" cy="40" r="3"/><circle class="bl" cx="36" cy="40" r="3"/>',
  masuno: '<circle class="ac" cx="24" cy="24" r="16"/><circle class="ln" cx="24" cy="24" r="16"/><text x="24" y="29.5" class="num">+1</text>',
  presente: '<rect class="bl" x="7" y="10" width="34" height="31" rx="3"/><rect class="ac" x="7" y="10" width="34" height="8" rx="3"/><path class="ln" d="M15 6V14M33 6V14M16 30L22 35L33 24"/><rect class="ln" x="7" y="10" width="34" height="31" rx="3"/>',
  bitacora: '<rect class="bl" x="6" y="8" width="36" height="32" rx="3"/><rect class="ac" x="11" y="14" width="7" height="7"/><rect class="ac" x="20.5" y="14" width="7" height="7"/><rect class="bl" x="30" y="14" width="7" height="7"/><rect class="ac" x="11" y="25" width="7" height="7"/><rect class="ac" x="20.5" y="25" width="7" height="7"/><rect class="ac" x="30" y="25" width="7" height="7"/><rect class="ln" x="6" y="8" width="36" height="32" rx="3"/>',
  podio: '<rect class="bl" x="5" y="26" width="13" height="16"/><rect class="ac" x="17.5" y="16" width="13" height="26"/><rect class="bl" x="30" y="31" width="13" height="11"/><path class="ln" d="M3 42H45"/><text x="24" y="31" class="num chico">1</text>',
  primero: '<rect class="ac" x="16" y="22" width="16" height="20"/><path class="ln" d="M8 42H40"/><path class="ac" d="M24 4L27 11L34 11.5L28.5 16L30.5 23L24 19L17.5 23L19.5 16L14 11.5L21 11Z"/><text x="24" y="37" class="num chico">1</text>',
  perfil: '<rect class="bl" x="5" y="10" width="38" height="28" rx="4"/><circle class="ac" cx="17" cy="22" r="6"/><path class="ac" d="M9 34C9 29 13 27 17 27C21 27 25 29 25 34Z"/><path class="ln" d="M29 18H38M29 24H38M29 30H35"/><circle class="ln" cx="17" cy="22" r="6"/><rect class="ln" x="5" y="10" width="38" height="28" rx="4"/>',
  reclamo: '<path class="ac" d="M7 9H41V31H22L13 39V31H7Z"/><path class="ln" d="M16 20L21 25L32 15"/><path class="ln" d="M7 9H41V31H22L13 39V31H7Z"/>',
  aporte: '<path class="ac" d="M9 8H39V32L31 40H9Z"/><path class="ln" d="M15 17H33M15 24H29M31 40V32H39"/><path class="ln" d="M9 8H39V32L31 40H9Z"/>',
  estrella: '<path class="ac" d="M24 5L29.5 17L42.5 18.5L33 27.5L35.5 40.5L24 34L12.5 40.5L15 27.5L5.5 18.5L18.5 17Z"/>',
  dado: '<rect class="ac" x="8" y="8" width="32" height="32" rx="6"/><circle cx="16" cy="16" r="3" fill="#1A2547"/><circle cx="24" cy="24" r="3" fill="#1A2547"/><circle cx="32" cy="32" r="3" fill="#1A2547"/>',
  lampara: '<path class="ac" d="M24 6A13 13 0 0 1 31 30V34H17V30A13 13 0 0 1 24 6Z"/><path class="ln" d="M18 38H30M20 42H28M24 20V28M20 22L24 26L28 22"/>',
  pincel: '<circle class="ac op" cx="18" cy="26" r="11"/><circle class="ln" cx="18" cy="26" r="11"/><circle class="ln" cx="30" cy="26" r="11"/><path class="ln" d="M32 6L42 16L28 30L22 30L22 24Z"/>',
  mes: '<rect class="bl" x="6" y="9" width="36" height="32" rx="3"/><rect class="ac" x="6" y="9" width="36" height="9" rx="3"/><path class="ln" d="M14 5V12M34 5V12"/><rect class="ln" x="6" y="9" width="36" height="32" rx="3"/><text x="24" y="35" class="num chico">30</text>',
  cincuenta: '<circle class="ac" cx="24" cy="24" r="17"/><circle class="ln" cx="24" cy="24" r="17"/><text x="24" y="29.5" class="num">50</text>',
  doscientas: '<circle class="ac" cx="24" cy="24" r="18"/><circle class="ln" cx="24" cy="24" r="18"/><circle class="ln fino" cx="24" cy="24" r="13"/><text x="24" y="28.5" class="num chico">200</text>',
  cadena3: '<path class="ln" d="M10 24H38"/><circle class="ac" cx="10" cy="24" r="6"/><circle class="ac" cx="24" cy="24" r="6"/><circle class="ac" cx="38" cy="24" r="6"/>',
  cadena7: '<path class="ln" d="M6 30L12 18L18 30L24 18L30 30L36 18L42 30"/><circle class="ac" cx="6" cy="30" r="3.5"/><circle class="ac" cx="12" cy="18" r="3.5"/><circle class="ac" cx="18" cy="30" r="3.5"/><circle class="ac" cx="24" cy="18" r="3.5"/><circle class="ac" cx="30" cy="30" r="3.5"/><circle class="ac" cx="36" cy="18" r="3.5"/><circle class="ac" cx="42" cy="30" r="3.5"/>',
  prop: '<circle class="ac" cx="24" cy="24" r="14"/><circle class="ln" cx="24" cy="24" r="14"/><text x="24" y="30" class="num">p</text>',
  conectivo: '<path class="ln" d="M15 24H33"/><circle class="ac" cx="12" cy="24" r="8"/><circle class="ac" cx="36" cy="24" r="8"/><text x="12" y="28.5" class="num chico">p</text><text x="36" y="28.5" class="num chico">q</text>',
  tautologia: '<rect class="ac" x="8" y="6" width="32" height="36" rx="2"/><path class="ln" d="M8 15H40M8 24H40M8 33H40"/><rect class="ln" x="8" y="6" width="32" height="36" rx="2"/><text x="24" y="13.5" class="num mini">V</text><text x="24" y="22.5" class="num mini">V</text><text x="24" y="31.5" class="num mini">V</text><text x="24" y="40.5" class="num mini">V</text>',
  arbol: '<path class="ln" d="M24 10L12 24M24 10L36 24M12 24L6 38M12 24L18 38M36 24L30 38M36 24L42 38"/><circle class="ac" cx="24" cy="10" r="4"/><circle class="ac" cx="12" cy="24" r="4"/><circle class="ac" cx="36" cy="24" r="4"/><circle class="ac" cx="6" cy="38" r="3.5"/><circle class="ac" cx="18" cy="38" r="3.5"/><circle class="ac" cx="30" cy="38" r="3.5"/><circle class="ac" cx="42" cy="38" r="3.5"/>',
};
const ICONO_UNIDAD = { 1: 'llaves', 2: 'venn', 3: 'compuerta', 4: 'grafo', 5: 'conteo', 6: 'domino', 7: 'recurrencia' };
const ICONOS_ACTIVIDAD = ['estrella', 'dado', 'lampara', 'grafo', 'venn', 'llaves', 'compuerta', 'tabla', 'arbol', 'dijkstra', 'domino', 'conteo', 'recurrencia', 'podio'];
const ICONO_DESAFIO = { D1: 'llaves', D2: 'venn', 'D3-1': 'tabla', 'D3-2': 'compuerta', 'D4-1': 'grafo', 'D4-2': 'dijkstra', D5: 'conteo', D6: 'domino', D7: 'recurrencia' };
const iconoEn = (nombre, x, y, size) => `<svg class="icono" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${ICONOS[nombre] || ICONOS.prop}</svg>`;
const icono = (nombre, size = 48) => `<svg class="icono" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${ICONOS[nombre] || ICONOS.prop}</svg>`;

/* ---------- Avatares (kit de AED Studio) ---------- */
const SELLO_PROFE = '<span class="aed-sello" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1 5L7 2L13 5L7 8Z" fill="#fff"/><path d="M4 6.5V9Q7 11 10 9V6.5" fill="#fff"/></svg></span>';
/* Accesorios desbloqueables (se dibujan encima del avatar, en su caja de 120 × 120). */
const TINTA = '#231815';
const ACCESORIOS_SVG = {
  pin: `<circle cx="100" cy="100" r="12" fill="#fcda00" stroke="${TINTA}" stroke-width="3"/><path d="M94.5 105L100 94.5L105.5 105" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  banderin: `<path d="M13 6V44" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/><path d="M14 8L38 16L14 24Z" fill="#df0615" stroke="${TINTA}" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 12L22.5 19L26 12" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  globos: `<path d="M88 30Q90 40 95 48M102 28Q99 40 95 48" fill="none" stroke="${TINTA}" stroke-width="1.8"/><circle cx="87" cy="20" r="10" fill="#8fb6ea" stroke="${TINTA}" stroke-width="2.5"/><circle cx="103" cy="18" r="10" fill="#fcda00" fill-opacity=".9" stroke="${TINTA}" stroke-width="2.5"/><path d="M82 15A6 6 0 0 1 86 12M98 13A6 6 0 0 1 102 10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  marco: `<rect x="3" y="3" width="114" height="114" fill="none" stroke="#fcda00" stroke-width="6" stroke-dasharray="12 7"/><rect x="0.5" y="0.5" width="119" height="119" fill="none" stroke="${TINTA}" stroke-width="1.5"/><rect x="6" y="6" width="108" height="108" fill="none" stroke="${TINTA}" stroke-width="1.5"/>`,
  orbita: `<ellipse cx="60" cy="22" rx="50" ry="11" fill="none" stroke="#004098" stroke-width="2.5" stroke-dasharray="5 4"/><circle cx="12" cy="24" r="5.5" fill="#fcda00" stroke="${TINTA}" stroke-width="2.5"/><circle cx="60" cy="11" r="5.5" fill="#fff" stroke="${TINTA}" stroke-width="2.5"/><circle cx="106" cy="27" r="5.5" fill="#fcda00" stroke="${TINTA}" stroke-width="2.5"/>`,
  laurel: [[1, 0], [-1, 120]].map(([s, x0]) => {
    const pts = [[14, 112], [10, 98], [9, 84], [11, 70]];
    const hojas = pts.map(([x, y], i) => `<ellipse cx="${x0 + s * x}" cy="${y}" rx="7" ry="3.6" transform="rotate(${s * (-55 + i * 8)} ${x0 + s * x} ${y})" fill="#5fae7e" stroke="${TINTA}" stroke-width="2"/>`).join('');
    return `<path d="M${x0 + s * 22} 116Q${x0 + s * 6} 96 ${x0 + s * 14} 64" fill="none" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/>${hojas}`;
  }).join(''),
  ruta: `<path d="M8 110L34 102L60 112L86 102L110 108" fill="none" stroke="#004098" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${[[8, 110], [34, 102], [60, 112], [86, 102]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fcda00" stroke="${TINTA}" stroke-width="2.2"/>`).join('')}<path d="M110 108V88" stroke="${TINTA}" stroke-width="2.5" stroke-linecap="round"/><path d="M110 89L98 93L110 97Z" fill="#df0615" stroke="${TINTA}" stroke-width="2" stroke-linejoin="round"/>`,
  aura: `<rect x="4.5" y="4.5" width="111" height="111" fill="none" stroke="#fcda00" stroke-width="9"/><rect x="0.5" y="0.5" width="119" height="119" fill="none" stroke="${TINTA}" stroke-width="1.5"/><rect x="9" y="9" width="102" height="102" fill="none" stroke="${TINTA}" stroke-width="1.5"/>${[[2, 2], [104, 2], [2, 104], [104, 104]].map(([x, y]) => `<rect x="${x}" y="${y}" width="14" height="14" fill="#fff" stroke="${TINTA}" stroke-width="2"/><circle cx="${x + 7}" cy="${y + 7}" r="2.4" fill="${TINTA}"/>`).join('')}`,
};
function avatarSvgCon(cfg, size, accesorio) {
  const svg = window.AEDAvatar.avatarSvg(cfg, size);
  return accesorio && ACCESORIOS_SVG[accesorio] ? svg.replace(/<\/svg>$/, ACCESORIOS_SVG[accesorio] + '</svg>') : svg;
}
function avatarHTML(codigo, size, rol = 'estudiante', accesorio = null) {
  const A = window.AEDAvatar;
  if (!A) return '';
  const cfg = A.codigoAAvatar(codigo, rol);
  return `<span class="aed-av-wrap"><span class="aed-av">${avatarSvgCon(cfg, size, rol === 'profe' ? null : accesorio)}</span>${rol === 'profe' ? SELLO_PROFE : ''}</span>`;
}

/* ---------- Visualizaciones de los juegos ---------- */
function visualHTML(v) {
  if (!v) return '';
  if (v.type === 'grafo') return visGrafo(v);
  if (v.type === 'venn') return visVenn(v);
  if (v.type === 'llaves') return visLlaves(v.circuito);
  if (v.type === 'compuertas') return visCompuertas(v.circuito);
  if (v.type === 'tabla') return visTabla(v);
  if (v.type === 'arbol') return visArbol(v);
  return '';
}

function visGrafo(g) {
  const p = Object.fromEntries(g.nodes.map(n => [n.id, n]));
  return `<svg class="vis vis-grafo" viewBox="0 0 300 260" role="img" aria-label="Grafo con vértices ${escV(g.nodes.map(n => n.id).join(', '))} y aristas ${escV(g.edges.map(e => e.join('–')).join(', '))}">
    ${g.edges.map(([a, b]) => `<line x1="${p[a].x}" y1="${p[a].y}" x2="${p[b].x}" y2="${p[b].y}"/>`).join('')}
    ${g.nodes.map(n => `<circle cx="${n.x}" cy="${n.y}" r="17"/><text x="${n.x}" y="${n.y}">${escV(n.id)}</text>`).join('')}</svg>`;
}

function visVenn(v) {
  const id = 'v' + (++idVisual);
  const tres = v.n === 3;
  const circ = tres
    ? [{ x: 128, y: 86, l: 'A' }, { x: 192, y: 86, l: 'B' }, { x: 160, y: 142, l: 'C' }]
    : [{ x: 125, y: 100, l: 'A' }, { x: 195, y: 100, l: 'B' }];
  const r = tres ? 56 : 64, H = tres ? 224 : 200;
  const box = `x="14" y="10" width="292" height="${H - 20}"`;
  const defs = circ.map((c, i) => `<clipPath id="${id}c${i}"><circle cx="${c.x}" cy="${c.y}" r="${r}"/></clipPath>`).join('')
    + v.regiones.map(m => `<mask id="${id}m${m}"><rect ${box} fill="#fff"/>${circ.map((c, i) => (m & (1 << i)) ? '' : `<circle cx="${c.x}" cy="${c.y}" r="${r}" fill="#000"/>`).join('')}</mask>`).join('');
  const zonas = v.regiones.map(m => {
    let el = `<rect class="zona" ${box} mask="url(#${id}m${m})"/>`;
    circ.forEach((c, i) => { if (m & (1 << i)) el = `<g clip-path="url(#${id}c${i})">${el}</g>`; });
    return el;
  }).join('');
  const etiquetas = circ.map((c, i) => {
    const dx = tres ? (i === 0 ? -46 : i === 1 ? 46 : 0) : (i === 0 ? -50 : 50);
    const dy = tres ? (i === 2 ? 58 : -46) : -52;
    return `<text class="etq" x="${c.x + dx}" y="${c.y + dy}">${c.l}</text>`;
  }).join('');
  return `<svg class="vis vis-venn" viewBox="0 0 320 ${H}" role="img" aria-label="Diagrama de Venn de ${tres ? 'tres' : 'dos'} conjuntos con una zona sombreada">
    <defs>${defs}</defs><rect class="universo" ${box} rx="4"/>${zonas}
    ${circ.map(c => `<circle class="borde" cx="${c.x}" cy="${c.y}" r="${r}"/>`).join('')}${etiquetas}<text class="etq u" x="26" y="${H - 20}">U</text></svg>`;
}

/* Circuito de llaves: serie = ∧, paralelo = ∨. */
function visLlaves(c, env) {
  const LW = 64, LH = 46, GAP = 14, M = 12;
  const tam = n => {
    if (n.op === 'lit') return { w: LW, h: LH };
    const a = tam(n.a), b = tam(n.b);
    return n.op === 'and' ? { w: a.w + GAP + b.w, h: Math.max(a.h, b.h) } : { w: Math.max(a.w, b.w) + 2 * M, h: a.h + b.h };
  };
  let svg = '';
  const H = (x1, x2, y) => { svg += `<path class="cable" d="M${x1} ${y}H${x2}"/>`; };
  const Vt = (x, y1, y2) => { svg += `<path class="cable" d="M${x} ${y1}V${y2}"/>`; };
  const dibujar = (n, x, y, w, h) => {
    const mid = y + h / 2;
    if (n.op === 'lit') {
      const bx = x + (w - 44) / 2;
      H(x, bx, mid); H(bx + 44, x + w, mid);
      const cerrada = env ? evalLlaves(n, env) : null;
      svg += `<g class="llave-g${cerrada === null ? '' : cerrada ? ' cerrada' : ' abierta'}" data-var="${escV(n.v)}"><rect class="llave" x="${bx}" y="${mid - 14}" width="44" height="28" rx="5"/><text class="lit" x="${bx + 22}" y="${mid}">${n.neg ? '¬' : ''}${escV(n.v)}</text></g>`;
      return;
    }
    const a = tam(n.a), b = tam(n.b);
    if (n.op === 'and') {
      const extra = w - (a.w + GAP + b.w);
      dibujar(n.a, x, mid - a.h / 2, a.w, a.h);
      H(x + a.w, x + a.w + GAP + extra, mid);
      dibujar(n.b, x + a.w + GAP + extra, mid - b.h / 2, b.w, b.h);
      return;
    }
    const ya = y + a.h / 2, yb = y + a.h + b.h / 2;
    H(x, x + M / 2, mid); Vt(x + M / 2, ya, yb); H(x + w - M / 2, x + w, mid); Vt(x + w - M / 2, ya, yb);
    for (const [k, t, yy, cy] of [[n.a, a, y, ya], [n.b, b, y + a.h, yb]]) {
      H(x + M / 2, x + M, cy);
      dibujar(k, x + M, yy, w - 2 * M, t.h);
      H(x + w - M, x + w - M / 2, cy);
    }
  };
  const t = tam(c);
  const W = t.w + 60, Ht = t.h + 16;
  dibujar(c, 30, 8, t.w, t.h);
  const mid = 8 + t.h / 2;
  if (env) {
    // Con estado: la lámpara reemplaza al borne final.
    const prende = evalLlaves(c, env);
    svg = `<path class="cable" d="M8 ${mid}H30M${30 + t.w} ${mid}H${W - 8}"/>` + svg + `<circle class="borne" cx="8" cy="${mid}" r="5"/>`
      + `<g class="lampara-g${prende ? ' prendida' : ''}"><circle class="halo-lampara" cx="${W + 14}" cy="${mid}" r="26"/><path class="bombita" d="M${W + 2} ${mid}A12 12 0 1 1 ${W + 26} ${mid}A12 12 0 0 1 ${W + 20} ${mid + 10}V${mid + 15}H${W + 8}V${mid + 10}A12 12 0 0 1 ${W + 2} ${mid}Z"/><path class="cable" d="M${W - 8} ${mid}H${W + 2}M${W + 10} ${mid + 20}H${W + 18}"/></g>`;
    return `<svg class="vis vis-llaves vis-lampara" viewBox="0 -12 ${W + 46} ${Ht + 24}" style="max-width:${Math.min(680, (W + 46) * 1.25)}px" role="img" aria-label="Circuito de llaves con lámpara: ${prende ? 'encendida' : 'apagada'}">${svg}</svg>`;
  }
  svg = `<path class="cable" d="M8 ${mid}H30M${30 + t.w} ${mid}H${W - 8}"/>` + svg + `<circle class="borne" cx="8" cy="${mid}" r="5"/><circle class="borne" cx="${W - 8}" cy="${mid}" r="5"/>`;
  return `<svg class="vis vis-llaves" viewBox="0 0 ${W} ${Ht}" style="max-width:${Math.min(620, W * 1.25)}px" role="img" aria-label="Circuito de llaves: las llaves en serie se cierran juntas y las ramas en paralelo son alternativas">${svg}</svg>`;
}

/* Circuito digital de dos niveles con buses de entrada A, B, C. */
function visCompuertas(c) {
  const bus = { A: 44, B: 70, C: 96 };
  const salida = { AND: 44, NAND: 52, OR: 48, NOR: 56 };
  let s = '';
  const linea = d => { s += `<path class="cable" d="${d}"/>`; };
  const forma = (tipo, x, cy) => {
    const and = tipo === 'AND' || tipo === 'NAND';
    const d = and ? `M${x} ${cy - 20}H${x + 24}A20 20 0 0 1 ${x + 24} ${cy + 20}H${x}Z`
      : `M${x - 3} ${cy - 20}Q${x + 12} ${cy} ${x - 3} ${cy + 20}Q${x + 30} ${cy + 20} ${x + 48} ${cy}Q${x + 30} ${cy - 20} ${x - 3} ${cy - 20}Z`;
    s += `<path class="compuerta" d="${d}"/>`;
    if (tipo === 'NAND') s += `<circle class="burbuja" cx="${x + 48}" cy="${cy}" r="4"/>`;
    if (tipo === 'NOR') s += `<circle class="burbuja" cx="${x + 52}" cy="${cy}" r="4"/>`;
    return x + salida[tipo];
  };
  const entradas = (g, cy) => {
    g.ins.forEach((e, k) => {
      const y = cy + (k ? 12 : -12), bx = bus[e.v], pin = g.tipo === 'OR' || g.tipo === 'NOR' ? 178 : 170;
      s += `<circle class="union" cx="${bx}" cy="${y}" r="3.2"/>`;
      if (e.neg) {
        linea(`M${bx} ${y}H${122}M${144} ${y}H${pin}`);
        s += `<path class="compuerta" d="M122 ${y - 8}L122 ${y + 8}L136 ${y}Z"/><circle class="burbuja" cx="139.5" cy="${y}" r="3.5"/>`;
      } else linea(`M${bx} ${y}H${pin}`);
    });
  };
  for (const [v, x] of Object.entries(bus)) { linea(`M${x} 26V198`); s += `<text class="lit" x="${x}" y="14">${v}</text>`; }
  entradas(c.g1, 62); entradas(c.g2, 158);
  const o1 = forma(c.g1.tipo, 170, 62), o2 = forma(c.g2.tipo, 170, 158);
  const pin3 = c.g3.tipo === 'OR' ? 288 : 280;
  linea(`M${o1} 62H252V98H${pin3}`); linea(`M${o2} 158H266V122H${pin3}`);
  const o3 = forma(c.g3.tipo, 280, 110);
  linea(`M${o3} 110H372`); s += `<text class="lit" x="386" y="110">Y</text>`;
  const nom = { AND: 'AND', OR: 'OR', NAND: 'NAND', NOR: 'NOR' };
  const desc = g => `${nom[g.tipo]} con entradas ${g.ins.map(e => (e.neg ? 'no ' : '') + e.v).join(' y ')}`;
  return `<svg class="vis vis-compuertas" viewBox="0 0 400 210" role="img" aria-label="Circuito digital: ${escV(desc(c.g1))}; ${escV(desc(c.g2))}; las dos salidas entran en una compuerta ${nom[c.g3.tipo]} que da Y">${s}</svg>`;
}

/* ---------- Juegos interactivos ---------- */
function evalLlaves(n, env) {
  if (n.op === 'lit') return n.neg ? !env[n.v] : !!env[n.v];
  return n.op === 'and' ? evalLlaves(n.a, env) && evalLlaves(n.b, env) : evalLlaves(n.a, env) || evalLlaves(n.b, env);
}
function visPintar(n, marcadas) {
  const id = 'p' + (++idVisual);
  const tres = n === 3;
  const circ = tres ? [{ x: 128, y: 86, l: 'A' }, { x: 192, y: 86, l: 'B' }, { x: 160, y: 142, l: 'C' }] : [{ x: 125, y: 100, l: 'A' }, { x: 195, y: 100, l: 'B' }];
  const r = tres ? 56 : 64, H = tres ? 224 : 200;
  const box = `x="14" y="10" width="292" height="${H - 20}"`;
  const defs = circ.map((c, i) => `<clipPath id="${id}c${i}"><circle cx="${c.x}" cy="${c.y}" r="${r}"/></clipPath>`).join('');
  // Las zonas se apilan de menos a más conjuntos: así el toque siempre cae en la zona más interna.
  const zonas = Array.from({ length: 1 << n }, (_, m) => m).sort((a, b) => popc(a) - popc(b)).map(m => {
    let el = `<rect class="zona-click${marcadas.includes(m) ? ' marcada' : ''}" data-region="${m}" ${box}/>`;
    circ.forEach((c, i) => { if (m & (1 << i)) el = `<g clip-path="url(#${id}c${i})">${el}</g>`; });
    return el;
  }).join('');
  const etiquetas = circ.map((c, i) => {
    const dx = tres ? (i === 0 ? -46 : i === 1 ? 46 : 0) : (i === 0 ? -50 : 50);
    const dy = tres ? (i === 2 ? 58 : -46) : -52;
    return `<text class="etq" x="${c.x + dx}" y="${c.y + dy}">${c.l}</text>`;
  }).join('');
  return `<svg class="vis vis-venn vis-pintar" viewBox="0 0 320 ${H}" role="group" aria-label="Diagrama de Venn: tocá las zonas para pintarlas">
    <defs>${defs}</defs>${zonas}<rect class="universo-borde" ${box} rx="4"/>
    ${circ.map(c => `<circle class="borde" cx="${c.x}" cy="${c.y}" r="${r}"/>`).join('')}${etiquetas}<text class="etq u" x="26" y="${H - 20}">U</text></svg>`;
}
const popc = m => m.toString(2).split('').filter(x => x === '1').length;

function visCamino(v, ruta) {
  const p = Object.fromEntries(v.nodes.map(n => [n.id, n]));
  const enRuta = (a, b) => ruta.some((x, i) => i > 0 && ((ruta[i - 1] === a && x === b) || (ruta[i - 1] === b && x === a)));
  const ultimo = ruta[ruta.length - 1];
  const vecinos = new Set(v.edges.filter(e => e.a === ultimo || e.b === ultimo).map(e => (e.a === ultimo ? e.b : e.a)));
  return `<svg class="vis vis-camino" viewBox="0 0 380 240" role="group" aria-label="Grafo ponderado: tocá los vértices para armar el camino de A a F">
    ${v.edges.map(e => { const a = p[e.a], b = p[e.b], cruza = ['B-E', 'C-D'].includes([e.a, e.b].sort().join('-')), t = cruza ? 0.3 : 0.5, mx = a.x + (b.x - a.x) * t, my = a.y + (b.y - a.y) * t;
      return `<line class="${enRuta(e.a, e.b) ? 'en-ruta' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><circle class="peso-fondo" cx="${mx}" cy="${my}" r="11"/><text class="peso" x="${mx}" y="${my}">${e.w}</text>`; }).join('')}
    ${v.nodes.map(n => `<g class="vertice${ruta.includes(n.id) ? ' en-ruta' : ''}${vecinos.has(n.id) && !ruta.includes(n.id) ? ' vecino' : ''}${n.id === ultimo ? ' ultimo' : ''}" data-v="${n.id}" tabindex="0" role="button" aria-label="Vértice ${n.id}">
      <circle cx="${n.x}" cy="${n.y}" r="19"/><text x="${n.x}" y="${n.y}">${n.id}</text></g>`).join('')}</svg>`;
}

function visTabla(v) {
  return `<table class="vis-tabla" aria-label="Tabla de la operación ${escV(v.op)}"><thead><tr><th scope="col">${escV(v.op)}</th>${v.elementos.map(e => `<th scope="col">${escV(e)}</th>`).join('')}</tr></thead>
    <tbody>${v.filas.map((f, i) => `<tr><th scope="row">${escV(v.elementos[i])}</th>${f.map(x => `<td>${escV(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function visArbol(v) {
  const p = Object.fromEntries(v.nodes.map(n => [n.id, n]));
  return `<svg class="vis vis-arbol" viewBox="0 0 360 230" role="img" aria-label="Árbol binario rotulado de ${v.nodes.length} nodos">
    ${v.edges.map(([a, b]) => `<line x1="${p[a].x}" y1="${p[a].y}" x2="${p[b].x}" y2="${p[b].y}"/>`).join('')}
    ${v.nodes.map(n => `<circle cx="${n.x}" cy="${n.y}" r="16" class="${/\d/.test(n.label) ? 'hoja' : ''}"/><text x="${n.x}" y="${n.y}">${escV(n.label)}</text>`).join('')}</svg>`;
}

window.Visuales = { visLlaves, visPintar, visCamino, evalLlaves, ICONO_UNIDAD, ICONOS_ACTIVIDAD, ACCESORIOS_SVG, avatarSvgCon, fmtExpr, exprLeida, icono, iconoEn, ICONO_DESAFIO, avatarHTML, visualHTML };
})();
