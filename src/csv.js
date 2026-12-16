// Lectura de listados de inscriptos: CSV (coma, punto y coma o tabulador) o las filas de un .xlsx.
// El encabezado puede estar en cualquiera de las primeras filas (los listados del sistema traen títulos arriba).
function parseCSV(text) {
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const firstLine = text.split('\n').find(l => l.trim()) || '';
  const delim = [';', ',', '\t'].map(d => [d, firstLine.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], field = '', inQ = false, linea = 1, inicio = 1;
  const cerrar = () => { row.push(field.trim()); if (row.some(f => f)) rows.push({ n: inicio, cols: row }); row = []; field = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else { if (c === '\n') linea++; field += c; }
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(field.trim()); field = ''; }
    else if (c === '\n') { cerrar(); linea++; inicio = linea; }
    else field += c;
  }
  if (field.length || row.length) cerrar();
  return rows;
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const esLegajo = h => /^(n(ro|°|º)?\.?\s*(de\s*)?)?legajo\b/.test(h) || h === 'leg' || h === 'leg.' || h === 'lu';
const esNombre = h => /^(alumno|alumna|estudiante|apellido y nombre|apellidos? y nombres?|nombre y apellido|nombres? y apellidos?|nombre completo|nombre|nombres)$/.test(h);
const esApellido = h => /^apellidos?$/.test(h);

// "ACOSTA,  Sandra Liliana" → "Acosta, Sandra Liliana". Solo cambia palabras escritas todas en mayúsculas.
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'di', 'van', 'von']);
function nombreProlijo(nombre) {
  const s = String(nombre || '').replace(/\s+/g, ' ').trim().replace(/\s*,\s*/, ', ').replace(/,\s*$/, '');
  const palabra = (w, primera) => {
    if (w !== w.toLocaleUpperCase('es') || !/\p{Lu}{2}/u.test(w)) return w; // ya tiene minúsculas: se respeta
    const low = w.toLocaleLowerCase('es');
    if (!primera && PARTICULAS.has(low)) return low;
    return low.replace(/(^|[-'’])(\p{L})/gu, (m, sep, l) => sep + l.toLocaleUpperCase('es'));
  };
  return s.split(', ').map(parte => parte.split(' ').map((w, i) => palabra(w, i === 0)).join(' ')).join(', ');
}

// filas: [{ n, cols }]. Devuelve { filas: [{legajo, nombre, linea}], errores, info }.
function inscriptosDesdeFilas(rows) {
  if (!rows.length) return { filas: [], errores: ['El archivo está vacío.'], info: {} };
  const info = {};
  let h = -1, iLeg = -1, iNom = -1, iApe = -1;
  for (let r = 0; r < Math.min(rows.length, 20) && h === -1; r++) {
    const cols = rows[r].cols.map(norm);
    const l = cols.findIndex(esLegajo);
    if (l === -1) continue;
    h = r; iLeg = l;
    iApe = cols.findIndex((c, i) => i !== l && esApellido(c));
    iNom = cols.findIndex((c, i) => i !== l && i !== iApe && esNombre(c));
    if (iNom === -1) iNom = cols.findIndex((c, i) => i !== l && i !== iApe && /nombre|alumn|estudiante/.test(c));
  }
  // Títulos arriba del encabezado: "Comision: 1 - 2026", "Alumnos cursando: ...".
  for (const row of rows.slice(0, h === -1 ? 0 : h)) {
    const t = row.cols.filter(Boolean).join(' ');
    let m;
    if ((m = t.match(/^comisi[oó]n\s*:?\s*(.+)$/i))) info.comision = m[1].trim();
    else if ((m = t.match(/^alumnos?\s+(?:cursando|inscriptos)\s*:?\s*(.+)$/i))) info.materia = m[1].trim();
  }
  let start = h + 1;
  if (h === -1) { iLeg = 0; iNom = 1; iApe = -1; start = 0; } // sin encabezado: legajo, nombre
  if (iNom === -1 && iApe === -1) iNom = iLeg === 0 ? 1 : 0;
  const filas = [], errores = [];
  for (let r = start; r < rows.length; r++) {
    const { n, cols } = rows[r];
    const legajo = String(cols[iLeg] || '').replace(/\s/g, '').replace(/\.0+$/, '');
    let nombre = iApe >= 0 && iNom >= 0 && iApe !== iNom
      ? [cols[iApe], cols[iNom]].filter(Boolean).join(', ')
      : (cols[iNom >= 0 ? iNom : iApe] || '');
    nombre = nombreProlijo(nombre);
    if (!legajo && !nombre) continue;
    if (!legajo) { errores.push(`Fila ${n}: falta el legajo de "${nombre}".`); continue; }
    if (!/^[A-Za-z0-9\-_.]{1,20}$/.test(legajo)) { errores.push(`Fila ${n}: el legajo "${legajo}" tiene caracteres no válidos.`); continue; }
    if (!nombre) { errores.push(`Fila ${n}: falta el nombre del legajo ${legajo}.`); continue; }
    filas.push({ legajo, nombre: nombre.slice(0, 120), linea: n });
  }
  return { filas, errores, info };
}

const inscriptosDesdeCSV = text => inscriptosDesdeFilas(parseCSV(text));

module.exports = { parseCSV, inscriptosDesdeCSV, inscriptosDesdeFilas, nombreProlijo };
