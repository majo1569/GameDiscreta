// Perfil "Conocé la comisión": preguntas opcionales y el resumen por comisión.
const { db } = require('./db');

// privada: solo se muestra agrupada (sin nombres) y con al menos MIN_GRUPO respuestas.
// frase: texto libre que se muestra anónimo.
const PREGUNTAS = [
  { id: 'edad', grupo: 'Sobre vos', tipo: 'numero', label: '¿Cuántos años tenés?', min: 16, max: 80, privada: true },
  { id: 'ciudad', grupo: 'Sobre vos', tipo: 'texto', label: '¿De qué ciudad sos?', max: 60, privada: true,
    sugerencias: ['Resistencia', 'Corrientes', 'Barranqueras', 'Fontana', 'Puerto Vilelas', 'Presidencia Roque Sáenz Peña', 'Villa Ángela', 'Charata', 'Formosa', 'Goya', 'Posadas'] },
  { id: 'convivencia', grupo: 'Sobre vos', tipo: 'opcion', label: '¿Con quién vivís?', privada: true,
    opciones: ['Con mi familia', 'Solo/a', 'Con amigos o compañeros', 'Con mi pareja', 'Otro'] },
  { id: 'trabaja', grupo: 'Sobre vos', tipo: 'opcion', label: '¿Trabajás además de estudiar?', privada: true, opciones: ['Sí', 'A veces', 'No'] },
  { id: 'primera_vez', grupo: 'Sobre vos', tipo: 'opcion', label: '¿Es la primera vez que cursás la materia?', privada: true, opciones: ['Sí', 'No, ya la cursé'] },

  { id: 'por_que', grupo: 'La carrera', tipo: 'largo', label: '¿Por qué elegiste Ingeniería en Sistemas?', max: 280, frase: true },
  { id: 'ilusion', grupo: 'La carrera', tipo: 'largo', label: '¿Qué es lo que más te ilusiona de la carrera?', max: 280, frase: true },
  { id: 'espera', grupo: 'La carrera', tipo: 'largo', label: '¿Qué esperás de esta materia?', max: 280, frase: true },
  { id: 'lenguaje', grupo: 'La carrera', tipo: 'texto', label: 'Un lenguaje o tecnología que te guste o quieras aprender', max: 40,
    sugerencias: ['Python', 'Java', 'C', 'C++', 'C#', 'JavaScript', 'TypeScript', 'PHP', 'Go', 'Rust', 'Kotlin', 'SQL', 'HTML y CSS'] },

  { id: 'tiempo_libre', grupo: 'Tiempo libre', tipo: 'largo', label: '¿Qué te gusta hacer en tu tiempo libre?', max: 200, frase: true },
  { id: 'deportes', grupo: 'Tiempo libre', tipo: 'opcion', label: '¿Te gustan los deportes?', opciones: ['Sí, mucho', 'Más o menos', 'No mucho'] },
  { id: 'deporte', grupo: 'Tiempo libre', tipo: 'texto', label: '¿Cuál practicás o mirás?', max: 40,
    sugerencias: ['Fútbol', 'Básquet', 'Vóley', 'Handball', 'Hockey', 'Rugby', 'Tenis', 'Pádel', 'Natación', 'Running', 'Gimnasio', 'Ciclismo', 'Artes marciales', 'eSports'] },
  { id: 'equipo', grupo: 'Tiempo libre', tipo: 'texto', label: '¿De qué equipo de fútbol sos?', max: 40,
    sugerencias: ['Boca Juniors', 'River Plate', 'Racing', 'Independiente', 'San Lorenzo', 'Sarmiento de Resistencia', 'Chaco For Ever', 'Boca Unidos', 'Mandiyú', 'Ninguno'] },
  { id: 'generos', grupo: 'Pelis, música y libros', tipo: 'multi', label: '¿Qué géneros de películas te gustan?', maxSel: 5,
    opciones: ['Acción', 'Aventura', 'Comedia', 'Drama', 'Terror', 'Suspenso', 'Ciencia ficción', 'Fantasía', 'Animación', 'Anime', 'Romance', 'Documental', 'Superhéroes'] },
  { id: 'serie', grupo: 'Pelis, música y libros', tipo: 'texto', label: 'La última película o serie que viste', max: 60 },
  { id: 'musica', grupo: 'Pelis, música y libros', tipo: 'texto', label: 'Una banda o artista que te guste', max: 60 },
  { id: 'libro', grupo: 'Pelis, música y libros', tipo: 'texto', label: 'El último libro que leíste', max: 80 },
  { id: 'recomienda', grupo: 'Pelis, música y libros', tipo: 'texto', label: 'Algo que le recomendarías a tu comisión (un juego, un canal, un podcast…)', max: 80 },
];
const PREG = Object.fromEntries(PREGUNTAS.map(p => [p.id, p]));
const MIN_GRUPO = 5; // respuestas mínimas para mostrar datos personales agrupados
const PARA_INSIGNIA = 12; // preguntas respondidas para "Perfil completo"

const limpiarTexto = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Valida lo que manda el formulario y devuelve solo respuestas válidas y no vacías.
function validarPerfil(body) {
  const out = {};
  for (const p of PREGUNTAS) {
    const v = body ? body[p.id] : undefined;
    if (v == null || v === '') continue;
    if (p.tipo === 'numero') {
      const n = parseInt(v, 10);
      if (!(n >= p.min && n <= p.max)) throw new Error(`La edad tiene que ser un número entre ${p.min} y ${p.max}.`);
      out[p.id] = n;
    } else if (p.tipo === 'opcion') {
      if (!p.opciones.includes(v)) throw new Error(`Elegí una opción válida en "${p.label}".`);
      out[p.id] = v;
    } else if (p.tipo === 'multi') {
      const arr = (Array.isArray(v) ? v : []).filter(x => p.opciones.includes(x));
      const unicos = [...new Set(arr)].slice(0, p.maxSel);
      if (unicos.length) out[p.id] = unicos;
    } else {
      const t = limpiarTexto(v, p.max);
      if (t) out[p.id] = t;
    }
  }
  return out;
}

// Qué respuestas eligió mostrar el estudiante en su perfil (por defecto, ninguna).
const limpiarVisibles = v => [...new Set((Array.isArray(v) ? v : []).filter(id => PREG[id]))];

async function leerPerfil(userId) {
  const r = (await db.get('SELECT datos, visibles, updated_at FROM perfiles WHERE user_id = ?', userId));
  if (!r) return { datos: {}, visibles: [], updated_at: null };
  let datos = {}, visibles = [];
  try { datos = JSON.parse(r.datos) || {}; } catch { datos = {}; }
  try { visibles = limpiarVisibles(JSON.parse(r.visibles)); } catch { visibles = []; }
  return { datos, visibles, updated_at: r.updated_at };
}
const respondidas = datos => PREGUNTAS.filter(p => datos[p.id] != null && datos[p.id] !== '' && !(Array.isArray(datos[p.id]) && !datos[p.id].length)).length;

/* ---------- Agrupar respuestas escritas a mano ---------- */
const sinTildes = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const clave = s => sinTildes(String(s).toLowerCase()).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\b(el|la|los|las|the|club|atletico|ca)\b/g, ' ').replace(/\s+/g, ' ').trim();

// Alias de equipos: el orden importa ("boca unidos" antes que "boca").
const EQUIPOS = [
  [/^(ningun[oa]?|nada|no( .*)?)$/, 'Ninguno'],
  [/boca unidos/, 'Boca Unidos'], [/boca/, 'Boca Juniors'], [/river/, 'River Plate'], [/racing/, 'Racing'],
  [/independiente|rojo/, 'Independiente'], [/san lorenzo|cuervo/, 'San Lorenzo'], [/huracan/, 'Huracán'], [/velez/, 'Vélez'],
  [/estudiantes/, 'Estudiantes'], [/gimnasia/, 'Gimnasia'], [/newell/, "Newell's"], [/central/, 'Rosario Central'],
  [/talleres/, 'Talleres'], [/belgrano/, 'Belgrano'], [/lanus/, 'Lanús'], [/banfield/, 'Banfield'], [/argentinos/, 'Argentinos Juniors'],
  [/sarmiento/, 'Sarmiento'], [/for ?ever/, 'Chaco For Ever'], [/mandiyu/, 'Mandiyú'], [/colon/, 'Colón'], [/union/, 'Unión'],
  [/tigre/, 'Tigre'], [/platense/, 'Platense'], [/godoy cruz/, 'Godoy Cruz'], [/tucuman/, 'Atlético Tucumán'],
];
const CIUDADES = [
  [/saenz pena|sanez pena|^pcia r s pena|^roque/, 'Presidencia Roque Sáenz Peña'], [/^resistencia/, 'Resistencia'], [/^corrientes/, 'Corrientes'],
  [/^barranqueras/, 'Barranqueras'], [/^fontana/, 'Fontana'], [/vilelas/, 'Puerto Vilelas'], [/villa angela/, 'Villa Ángela'],
];
function canonico(id, texto) {
  const k = clave(texto);
  const tabla = id === 'equipo' ? EQUIPOS : id === 'ciudad' ? CIUDADES : null;
  if (tabla) for (const [re, nombre] of tabla) if (re.test(k)) return { k: clave(nombre), nombre };
  return { k, nombre: null };
}
const tituloBonito = s => s.length && s === s.toLowerCase() ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// Cuenta respuestas de texto agrupando variantes ("boca", "Boca Jrs" → Boca Juniors).
function agruparTexto(filas, id) {
  const grupos = new Map();
  for (const f of filas) {
    const v = f.datos[id];
    if (!v) continue;
    const { k, nombre } = canonico(id, v);
    if (!k) continue;
    if (!grupos.has(k)) grupos.set(k, { nombre, variantes: new Map(), n: 0 });
    const g = grupos.get(k);
    g.n++;
    g.variantes.set(v, (g.variantes.get(v) || 0) + 1);
  }
  return [...grupos.values()].map(g => {
    const nombre = g.nombre || tituloBonito([...g.variantes.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0]);
    return { nombre, n: g.n };
  }).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'));
}
const contarOpciones = (filas, p) => p.opciones.map(o => ({ nombre: o, n: filas.filter(f => (p.tipo === 'multi' ? (f.datos[p.id] || []).includes(o) : f.datos[p.id] === o)).length }));

const RANGOS_EDAD = [['18 o menos', 0, 18], ['19', 19, 19], ['20', 20, 20], ['21', 21, 21], ['22–24', 22, 24], ['25–29', 25, 29], ['30 o más', 30, 200]];

const VACIAS = new Set('a al algo algun alguna como con de del el ella en es esta este hacer la las le lo los me mi mis muy no o para pero por que se sea ser si sin su sus te tambien tiempo todo un una uno y ya yo libre mas gusta gustan me gusta mucho cosas veces hago estar ir ver'.split(' '));
function palabras(filas, id, n = 24) {
  const c = new Map(); // clave sin tildes → { n, formas }
  for (const f of filas) {
    const t = f.datos[id]; if (!t) continue;
    const vistas = new Set();
    for (const original of t.toLowerCase().split(/[^a-záéíóúüñ0-9]+/)) {
      const w = sinTildes(original);
      if (w.length < 3 || VACIAS.has(w) || vistas.has(w)) continue;
      vistas.add(w);
      if (!c.has(w)) c.set(w, { n: 0, formas: new Map() });
      const g = c.get(w); g.n++; g.formas.set(original, (g.formas.get(original) || 0) + 1);
    }
  }
  return [...c.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])).slice(0, n)
    .map(([, g]) => ({ palabra: [...g.formas.entries()].sort((a, b) => b[1] - a[1] || (b[0] !== sinTildes(b[0])) - (a[0] !== sinTildes(a[0])))[0][0], n: g.n }));
}

// Mezcla estable por día, para que las frases roten sin saltar en cada recarga.
function mezclar(arr, semilla) {
  let s = 0; for (const ch of semilla) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Respuestas que se muestran en el perfil de una persona: todas para la cátedra, solo las visibles para el resto.
function respuestasDe(perfil, todas) {
  return PREGUNTAS.filter(q => perfil.datos[q.id] != null && (todas || perfil.visibles.includes(q.id)))
    .map(q => ({ id: q.id, grupo: q.grupo, label: q.label, valor: Array.isArray(perfil.datos[q.id]) ? perfil.datos[q.id].join(', ') : String(perfil.datos[q.id]), visible: perfil.visibles.includes(q.id) }));
}

// Resumen de una comisión: solo totales y frases sin nombre; nunca qué contestó cada persona.
// personaDe(row) arma { nombre, avatar, accesorio } para el mosaico de quienes completaron su perfil.
async function conoceComision(comisionId, personaDe, hoy) {
  const total = (await db.get("SELECT COUNT(*) n FROM users WHERE comision_id = ? AND role = 'alumno' AND activo = 1", comisionId)).n;
  const filas = (await db.all(`SELECT u.id, u.nombre, u.alias, u.avatar, u.accesorio, p.datos
                            FROM perfiles p JOIN users u ON u.id = p.user_id
                            WHERE u.comision_id = ? AND u.role = 'alumno' AND u.activo = 1`, comisionId))
    .map(r => { let d = {}; try { d = JSON.parse(r.datos) || {}; } catch { d = {}; } return { datos: d, persona: personaDe(r) }; })
    .filter(f => respondidas(f.datos) > 0);
  // Con muy pocos perfiles, cualquier resumen dejaría ver la respuesta de una persona.
  if (filas.length < MIN_GRUPO) return { total, respondieron: filas.length, minGrupo: MIN_GRUPO, bloqueado: true, caras: [] };
  const con = id => filas.filter(f => f.datos[id] != null);
  const privado = (id, fn) => { const fs = con(id); return fs.length >= MIN_GRUPO ? { n: fs.length, datos: fn(fs) } : { n: fs.length, datos: null }; };

  const ciudades = privado('ciudad', fs => {
    const g = agruparTexto(fs, 'ciudad');
    const grandes = g.filter(x => x.n >= 2), otras = g.filter(x => x.n < 2).reduce((s, x) => s + x.n, 0);
    return otras ? grandes.concat([{ nombre: 'Otras ciudades', n: otras, otras: true }]) : grandes;
  });
  const edades = privado('edad', fs => RANGOS_EDAD.map(([nombre, a, b]) => ({ nombre, n: fs.filter(f => f.datos.edad >= a && f.datos.edad <= b).length })));
  const frasesDe = id => {
    const vistas = new Set();
    const unicas = con(id).map(f => f.datos[id]).filter(t => { const k = clave(t); if (vistas.has(k)) return false; vistas.add(k); return true; });
    return mezclar(unicas, id + hoy).slice(0, 18);
  };

  return {
    total, respondieron: filas.length, minGrupo: MIN_GRUPO,
    caras: mezclar(filas.map(f => f.persona), 'caras' + hoy).slice(0, 40),
    edades, ciudades,
    convivencia: privado('convivencia', fs => contarOpciones(fs, PREG.convivencia)),
    trabaja: privado('trabaja', fs => contarOpciones(fs, PREG.trabaja)),
    primeraVez: privado('primera_vez', fs => contarOpciones(fs, PREG.primera_vez)),
    deportes: { n: con('deportes').length, datos: contarOpciones(con('deportes'), PREG.deportes) },
    deporte: agruparTexto(filas, 'deporte').slice(0, 8),
    equipos: agruparTexto(filas, 'equipo').slice(0, 10),
    generos: { n: con('generos').length, datos: contarOpciones(con('generos'), PREG.generos).filter(x => x.n).sort((a, b) => b.n - a.n) },
    lenguajes: agruparTexto(filas, 'lenguaje').slice(0, 10),
    series: agruparTexto(filas, 'serie').slice(0, 18),
    libros: agruparTexto(filas, 'libro').slice(0, 18),
    musica: agruparTexto(filas, 'musica').slice(0, 18),
    recomienda: agruparTexto(filas, 'recomienda').slice(0, 12),
    tiempoLibre: palabras(filas, 'tiempo_libre'),
    frases: { por_que: frasesDe('por_que'), ilusion: frasesDe('ilusion'), espera: frasesDe('espera') },
  };
}

module.exports = { PREGUNTAS, MIN_GRUPO, PARA_INSIGNIA, validarPerfil, leerPerfil, respondidas, conoceComision, limpiarVisibles, respuestasDe };
