// Lectura de CSV de inscriptos: acepta coma, punto y coma o tabulador, con o sin encabezado.
function parseCSV(text) {
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const firstLine = text.split('\n').find(l => l.trim()) || '';
  const delim = [';', ',', '\t'].map(d => [d, firstLine.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.map(r => r.map(f => f.trim())).filter(r => r.some(f => f));
}

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Devuelve [{legajo, nombre, linea}] y errores de formato.
function inscriptosDesdeCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return { filas: [], errores: ['El archivo está vacío.'] };
  const head = rows[0].map(norm);
  let iLeg = head.findIndex(h => h.includes('legajo') || h === 'leg' || h === 'lu');
  let iApe = head.findIndex(h => h.startsWith('apellido') && !h.includes('nombre'));
  let iNom = head.findIndex(h => h.includes('nombre'));
  let start = 1;
  if (iLeg === -1) { iLeg = 0; iNom = 1; iApe = -1; start = 0; } // sin encabezado: legajo, nombre
  if (iNom === -1 && iApe === -1) iNom = iLeg === 0 ? 1 : 0;
  const filas = [], errores = [];
  for (let r = start; r < rows.length; r++) {
    const cols = rows[r];
    const legajo = (cols[iLeg] || '').replace(/\s/g, '');
    let nombre = iApe >= 0 && iNom >= 0 && iApe !== iNom
      ? [cols[iApe], cols[iNom]].filter(Boolean).join(', ')
      : (cols[iNom >= 0 ? iNom : iApe] || '');
    nombre = nombre.replace(/\s+/g, ' ').trim();
    const linea = r + 1;
    if (!legajo) { errores.push(`Línea ${linea}: falta el legajo.`); continue; }
    if (!/^[A-Za-z0-9\-_.]{1,20}$/.test(legajo)) { errores.push(`Línea ${linea}: el legajo "${legajo}" tiene caracteres no válidos.`); continue; }
    if (!nombre) { errores.push(`Línea ${linea}: falta el nombre del legajo ${legajo}.`); continue; }
    filas.push({ legajo, nombre: nombre.slice(0, 120), linea });
  }
  return { filas, errores };
}

module.exports = { parseCSV, inscriptosDesdeCSV };
