// Lectura mínima de planillas .xlsx (las que descarga el sistema de la facultad o se guardan desde Excel).
// Devuelve las filas de la primera hoja como texto. Sin dependencias: un .xlsx es un zip con XML adentro.
const zlib = require('zlib');

const MAX_DESCOMPRIMIDO = 30 * 1024 * 1024; // corta archivos inflados a propósito

function leerZip(buf) {
  let e = buf.length - 22;
  const limite = Math.max(0, buf.length - 22 - 65535);
  while (e >= limite && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < limite) throw new Error('El archivo no es un .xlsx válido.');
  const total = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16);
  const archivos = new Map();
  for (let i = 0; i < total; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('El archivo no es un .xlsx válido.');
    const metodo = buf.readUInt16LE(p + 10), comprimido = buf.readUInt32LE(p + 20), real = buf.readUInt32LE(p + 24);
    const largoNombre = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), comentario = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    archivos.set(buf.toString('utf8', p + 46, p + 46 + largoNombre), { metodo, comprimido, real, local });
    p += 46 + largoNombre + extra + comentario;
  }
  return nombre => {
    const f = archivos.get(nombre);
    if (!f) return null;
    if (f.local + 30 > buf.length) throw new Error('El archivo .xlsx está dañado.');
    const inicio = f.local + 30 + buf.readUInt16LE(f.local + 26) + buf.readUInt16LE(f.local + 28);
    const datos = buf.subarray(inicio, inicio + f.comprimido);
    if (f.metodo === 0) return datos.toString('utf8');
    if (f.metodo !== 8) throw new Error('El .xlsx usa una compresión que no se puede leer. Guardalo de nuevo desde Excel.');
    return zlib.inflateRawSync(datos, { maxOutputLength: MAX_DESCOMPRIMIDO }).toString('utf8');
  };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const desescapar = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, k) =>
  k[0] === '#' ? String.fromCodePoint(k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)) : ENT[k.toLowerCase()]);
const textos = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => desescapar(m[1])).join('');
const atributo = (attrs, n) => { const m = attrs.match(new RegExp(`\\b${n}="([^"]*)"`)); return m ? m[1] : null; };
const columna = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

// [{ n: número de fila en Excel, cols: [texto, ...] }] de la primera hoja.
function filasXLSX(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('El archivo está vacío.');
  if (buf.readUInt32LE(0) === 0xe011cfd0) throw new Error('Es un archivo .xls viejo: abrilo en Excel y guardalo como .xlsx o .csv.');
  const leer = leerZip(buf);
  const libro = leer('xl/workbook.xml');
  if (!libro) throw new Error('El archivo no es una planilla .xlsx.');
  let hoja = 'xl/worksheets/sheet1.xml';
  const primera = libro.match(/<sheet\b[^>]*>/);
  const rels = leer('xl/_rels/workbook.xml.rels');
  if (primera && rels) {
    const id = atributo(primera[0], 'r:id');
    const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map(m => m[0]).find(r => atributo(r, 'Id') === id);
    const destino = rel && atributo(rel, 'Target');
    if (destino) hoja = destino.startsWith('/') ? destino.slice(1) : 'xl/' + destino.replace(/^\.\//, '');
  }
  const xml = leer(hoja);
  if (!xml) throw new Error('No se encontró la hoja de la planilla.');
  const compartidos = (() => { const s = leer('xl/sharedStrings.xml'); return s ? [...s.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textos(m[1])) : []; })();
  const filas = [];
  for (const m of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const n = parseInt(atributo(m[1], 'r'), 10) || filas.length + 1;
    const cols = [];
    for (const c of (m[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = atributo(c[1], 'r'), tipo = atributo(c[1], 't'), cuerpo = c[2] || '';
      const i = ref ? columna(ref) : cols.length;
      const v = (cuerpo.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      let valor = '';
      if (tipo === 's') valor = compartidos[parseInt(v, 10)] ?? '';
      else if (tipo === 'inlineStr') valor = textos(cuerpo);
      else if (tipo === 'b') valor = v === '1' ? 'VERDADERO' : 'FALSO';
      else if (v != null) valor = desescapar(v);
      if (i >= 0 && i < 200) cols[i] = valor.trim();
    }
    for (let i = 0; i < cols.length; i++) if (cols[i] == null) cols[i] = '';
    if (cols.some(x => x)) filas.push({ n, cols });
  }
  return filas;
}

module.exports = { filasXLSX };
