/* Game Discreta — reclamos de puntos de clase, perfil "Conocé la comisión" y su tablero. */
'use strict';

/* ================= Reclamos (estudiantes) ================= */
const ESTADO_RECLAMO = { pendiente: ['pend', 'Esperando revisión'], aprobado: ['ok', 'Aprobado'], rechazado: ['no', 'No aprobado'] };

function reclamosAlumnoHTML(lista) {
  return `<div class="mapa-head"><h2>Puntos de clase</h2><button class="btn primario chico" id="nuevo-reclamo">Reclamar puntos</button></div>
    <p class="small muted" style="margin-top:6px">¿Un profe te dio puntos en clase y todavía no los ves? Pedilos acá y la cátedra los aprueba.</p>
    ${lista.length ? `<ul class="reclamos-lista">${lista.map(r => {
      const [cl, txt] = ESTADO_RECLAMO[r.estado];
      const pts = r.estado === 'aprobado' ? r.puntos_aprobados : r.puntos;
      return `<li><span class="rec-pts ${cl}">${signo(pts)}</span>
        <span class="rec-txt"><b>${esc(r.motivo)}</b><span class="small muted">Clase del ${esc(fmtFechaCorta(r.fecha_clase))}${r.docente ? ' · ' + esc(r.docente) : ''}</span>
        ${r.respuesta ? `<span class="small">“${esc(r.respuesta)}”${r.resuelto_por ? ' · ' + esc(r.resuelto_por) : ''}</span>` : ''}</span>
        <span class="rec-estado"><span class="etiqueta ${cl}">${txt}</span>${r.estado === 'pendiente' ? `<button class="link-btn" data-cancelar="${r.id}">Cancelar</button>` : ''}</span></li>`;
    }).join('')}</ul>` : ''}`;
}
function conectarReclamosAlumno(box) {
  $('#nuevo-reclamo', box).onclick = () => modalReclamo();
  $$('[data-cancelar]', box).forEach(b => b.onclick = async () => {
    if (!confirm('¿Cancelar este reclamo?')) return;
    try { await DEL('/api/reclamos/' + b.dataset.cancelar); toast('Reclamo cancelado.'); router(); } catch (e) { errorToast(e); }
  });
}
async function modalReclamo() {
  const r = await GET('/api/reclamos');
  const pend = r.reclamos.filter(x => x.estado === 'pendiente').length;
  if (!r.tope) return abrirModal('<h2>Reclamos desactivados</h2><p>La cátedra desactivó los reclamos de puntos por ahora.</p><div class="btn-row"><button class="btn primario" onclick="cerrarModal()">Entendido</button></div>');
  abrirModal(`<h2>Reclamar puntos de clase</h2>
    <p class="muted">Contá qué hiciste y cuántos puntos te dijeron. Un docente lo revisa y, si lo aprueba, los puntos se suman solos.</p>
    <form id="f-rec" class="form-grid">
      <label class="campo full">¿Qué hiciste?<span class="ayuda">Por ejemplo: "Pasé al pizarrón con el ejercicio 4 de Venn".</span><input class="input" name="motivo" required minlength="5" maxlength="160" autocomplete="off"></label>
      <label class="campo">Puntos<span class="ayuda">De 1 a ${r.tope}</span><input class="input" type="number" name="puntos" min="1" max="${r.tope}" value="${Math.min(5, r.tope)}" required></label>
      <label class="campo">Día de la clase<span class="ayuda">De los últimos 30 días</span><input class="input" type="date" name="fecha" min="${r.desde}" max="${r.hoy}" value="${r.hoy}" required></label>
      <label class="campo full">¿Qué docente te los dio?<select class="input" name="docente"><option value="">No me acuerdo</option>${r.docentes.map(d => `<option value="${d.id}">${esc(d.nombre)}</option>`).join('')}</select></label>
      <p class="small muted full">${pend ? `Tenés ${plural(pend, 'reclamo pendiente', 'reclamos pendientes')} (máximo ${r.maxPendientes}).` : `Podés tener hasta ${r.maxPendientes} reclamos esperando a la vez.`}</p>
      <div class="btn-row full"><button class="btn primario">Enviar reclamo</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button></div>
    </form>`, b => {
    $('#f-rec', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try {
        await POST('/api/reclamos', { motivo: f.motivo.value, puntos: f.puntos.value, fecha_clase: f.fecha.value, docente_id: f.docente.value || null });
        cerrarModal(); toast('Listo. La cátedra va a revisar tu reclamo.'); router();
      } catch (ex) { errorToast(ex); }
    };
  });
}

/* ================= Perfil "Conocé la comisión" (estudiantes) ================= */
async function seccionPerfilComision(box, bienvenida) {
  const p = await GET('/api/me/perfil');
  const d = p.datos;
  const grupos = [...new Set(p.preguntas.map(q => q.grupo))];
  const vis = new Set(p.visibles || []);
  const ojo = q => `<label class="vis-toggle" title="Si lo marcás, tus compañeros ven esta respuesta en tu perfil"><input type="checkbox" data-vis="${q.id}" ${vis.has(q.id) ? 'checked' : ''}><span>Visible en mi perfil</span></label>`;
  const campo = q => `<div class="pf-item ${q.tipo === 'largo' || q.tipo === 'multi' ? 'full' : ''}">${campoBase(q)}${ojo(q)}</div>`;
  const campoBase = q => {
    const v = d[q.id];
    const id = 'pf-' + q.id;
    if (q.tipo === 'opcion') return `<fieldset class="pf-campo"><legend>${esc(q.label)}</legend><div class="chips-op">${q.opciones.map(o => `<label class="chip-op"><input type="radio" name="${q.id}" value="${esc(o)}" ${v === o ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div></fieldset>`;
    if (q.tipo === 'multi') return `<fieldset class="pf-campo"><legend>${esc(q.label)} <span class="ayuda">Hasta ${q.maxSel}</span></legend><div class="chips-op">${q.opciones.map(o => `<label class="chip-op"><input type="checkbox" name="${q.id}" value="${esc(o)}" ${(v || []).includes(o) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div></fieldset>`;
    if (q.tipo === 'largo') return `<label class="campo" for="${id}">${esc(q.label)}<textarea class="input" id="${id}" name="${q.id}" maxlength="${q.max}" rows="2">${esc(v || '')}</textarea></label>`;
    if (q.tipo === 'numero') return `<label class="campo" for="${id}">${esc(q.label)}<input class="input" type="number" id="${id}" name="${q.id}" min="${q.min}" max="${q.max}" value="${esc(v ?? '')}" style="max-width:140px"></label>`;
    return `<label class="campo" for="${id}">${esc(q.label)}<input class="input" id="${id}" name="${q.id}" maxlength="${q.max}" value="${esc(v || '')}" ${q.sugerencias ? `list="dl-${q.id}"` : ''} autocomplete="off">
      ${q.sugerencias ? `<datalist id="dl-${q.id}">${q.sugerencias.map(s => `<option value="${esc(s)}">`).join('')}</datalist>` : ''}</label>`;
  };
  const resp = () => p.preguntas.filter(q => d[q.id] != null && !(Array.isArray(d[q.id]) && !d[q.id].length)).length;
  box.innerHTML = `
    ${bienvenida ? '<div class="bienvenida"><b>¡Bienvenida, bienvenido!</b> Armá tu avatar arriba y contanos un poco de vos acá abajo. Todo es opcional.</div>' : ''}
    <div class="mapa-head"><div><h2>Completá tu perfil</h2><p class="small muted" style="margin-top:4px">Con tus respuestas armamos <a href="#/comision">Conocé la comisión</a>. Todas las preguntas son opcionales.</p></div>
      <div class="pf-progreso"><b id="pf-n">${resp()}</b><span class="small muted">de ${p.preguntas.length} · con ${p.meta} ganás la insignia <i>Perfil completo</i></span><div class="mini-barra"><i id="pf-barra" style="width:${Math.min(100, resp() / p.meta * 100)}%"></i></div></div></div>
    <div class="aviso-privado small"><b>Vos elegís qué se ve.</b> Tu comisión ve en tu perfil tu avatar, tu rango, tus insignias y <b>solo las respuestas que marques como visibles</b>. Los gráficos de "Conocé la comisión" son anónimos: suman las respuestas de todos, sin nombres, y los datos personales aparecen recién con ${p.minGrupo} respuestas. La cátedra ve tu perfil completo.</div>
    <div class="btn-row" style="margin-top:10px"><button type="button" class="btn chico" id="vis-todas">Hacer visibles todas</button><button type="button" class="btn chico" id="vis-ninguna">Ocultar todas</button><button type="button" class="btn chico" id="ver-como">Ver cómo me ven</button></div>
    <form id="f-perfil">
      ${grupos.map(g => `<fieldset class="pf-grupo"><legend>${esc(g)}</legend><div class="form-grid">${p.preguntas.filter(q => q.grupo === g).map(campo).join('')}</div></fieldset>`).join('')}
      <div class="btn-row"><button class="btn primario">Guardar mi perfil</button>${p.updated_at ? `<span class="small muted">Guardado el ${fmtFecha(p.updated_at)}</span>` : ''}</div>
    </form>`;
  const f = $('#f-perfil', box);
  const leer = () => {
    const out = {};
    for (const q of p.preguntas) {
      if (q.tipo === 'multi') out[q.id] = $$(`input[name="${q.id}"]:checked`, f).map(i => i.value);
      else if (q.tipo === 'opcion') { const x = $(`input[name="${q.id}"]:checked`, f); out[q.id] = x ? x.value : null; }
      else out[q.id] = f.elements[q.id].value.trim() || null;
    }
    return out;
  };
  // Tocar de nuevo una opción elegida la desmarca (para poder dejarla sin responder).
  $$('.chip-op input[type=radio]', f).forEach(i => { i.onmousedown = () => { i.dataset.antes = i.checked; }; i.onclick = () => { if (i.dataset.antes === 'true') i.checked = false; i.dataset.antes = ''; }; });
  f.querySelectorAll('input[type=checkbox][name="generos"]').forEach(i => i.onchange = () => {
    const marcadas = $$('input[name="generos"]:checked', f);
    if (marcadas.length > 5) { i.checked = false; toast('Elegí hasta 5 géneros.'); }
  });
  $('#vis-todas', box).onclick = () => $$('[data-vis]', box).forEach(i => { i.checked = true; });
  $('#vis-ninguna', box).onclick = () => $$('[data-vis]', box).forEach(i => { i.checked = false; });
  $('#ver-como', box).onclick = () => modalCompa(USER.id).catch(errorToast);
  f.onsubmit = async e => {
    e.preventDefault();
    try {
      const datos = leer();
      const r = await PUT('/api/me/perfil', { datos, visibles: $$('[data-vis]:checked', box).map(i => i.dataset.vis) });
      Object.keys(d).forEach(k => delete d[k]); Object.assign(d, Object.fromEntries(Object.entries(datos).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length))));
      $('#pf-n', box).textContent = r.respondidas; $('#pf-barra', box).style.width = Math.min(100, r.respondidas / r.meta * 100) + '%';
      toast(r.respondidas >= r.meta ? '¡Perfil completo! Ya tenés la insignia.' : 'Perfil guardado.');
    } catch (ex) { errorToast(ex); }
  };
}

/* ================= Tablero "Conocé la comisión" ================= */
// Colores de categorías (validados para daltonismo); siempre van con etiqueta y número visibles.
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];
const pct = (n, t) => (t ? Math.round(n / t * 100) : 0);

function barrasH(items, opts = {}) {
  const lista = items.filter(i => i.n > 0);
  if (!lista.length) return `<p class="muted small">${esc(opts.vacio || 'Todavía no hay respuestas.')}</p>`;
  const max = Math.max(...lista.map(i => i.n));
  return `<ul class="barras-h">${lista.map(i => `<li title="${esc(i.nombre)}: ${plural(i.n, 'persona')}"><span class="bh-n">${esc(i.nombre)}</span>
    <span class="bh-track"><i class="${i.otras ? 'gris' : ''}" style="width:${(i.n / max * 100).toFixed(1)}%"></i></span><b>${i.n}</b></li>`).join('')}</ul>`;
}
function columnasSVG(items) {
  const W = 320, H = 170, pad = 6, base = H - 26;
  const max = Math.max(1, ...items.map(i => i.n));
  const bw = (W - pad * 2) / items.length;
  return `<svg class="columnas" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(items.map(i => `${i.nombre} años: ${i.n}`).join(', '))}">
    <line x1="${pad}" x2="${W - pad}" y1="${base}" y2="${base}" class="eje"/>
    ${items.map((it, k) => {
      const h = it.n / max * (base - 24), x = pad + k * bw + bw * 0.18, w = bw * 0.64;
      return `<g><title>${esc(it.nombre)} años: ${plural(it.n, 'persona')}</title>
        ${it.n ? `<path d="M${x},${base} v${-(h - 4)} q0,-4 4,-4 h${w - 8} q4,0 4,4 v${h - 4} z" class="col"/>` : ''}
        <text x="${x + w / 2}" y="${base - h - 6}" class="val">${it.n || ''}</text>
        ${it.nombre.includes(' ') ? `<text x="${x + w / 2}" y="${base + 14}" class="lab">${esc(it.nombre.split(' ')[0])}</text><text x="${x + w / 2}" y="${base + 25}" class="lab">${esc(it.nombre.split(' ').slice(1).join(' '))}</text>` : `<text x="${x + w / 2}" y="${base + 16}" class="lab">${esc(it.nombre)}</text>`}</g>`;
    }).join('')}</svg>`;
}
function segmentos(items) {
  const lista = items.filter(i => i.n > 0);
  const t = lista.reduce((s, i) => s + i.n, 0);
  if (!t) return '<p class="muted small">Todavía no hay respuestas.</p>';
  return `<div class="segmentos" role="img" aria-label="${esc(lista.map(i => `${i.nombre}: ${i.n}`).join(', '))}">${lista.map((i, k) => `<i title="${esc(i.nombre)}: ${i.n} (${pct(i.n, t)}%)" style="flex:${i.n};background:${SERIES[items.indexOf(i) % SERIES.length]}"></i>`).join('')}</div>
    <ul class="leyenda-seg">${lista.map(i => `<li><span class="sw" style="background:${SERIES[items.indexOf(i) % SERIES.length]}"></span>${esc(i.nombre)} <b>${pct(i.n, t)}%</b> <span class="muted">(${i.n})</span></li>`).join('')}</ul>`;
}
function privadoHTML(bloque, minimo, render) {
  if (bloque.datos) return render(bloque.datos) + `<p class="small muted nota-n">${plural(bloque.n, 'respuesta')}</p>`;
  return `<p class="muted small privado">Se muestra cuando respondan al menos ${minimo} (${bloque.n === 1 ? 'va 1' : `van ${bloque.n}`}). Así nadie queda identificado.</p>`;
}
const hashColor = (s, n) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
const TAPAS = ['#2F5BFF', '#1A2547', '#0E8F5E', '#D93A40', '#FFD84A', '#7C86A3'];

async function vistaConoce(selId) {
  const esDoc = USER.role === 'docente';
  let comisiones = [];
  let cid = '';
  if (esDoc) {
    comisiones = (await GET('/api/docente/comisiones')).comisiones;
    const actual = comisiones.find(c => String(c.id) === String(selId)) || comisiones.find(c => String(c.id) === sessionStorage.getItem('com')) || comisiones[0];
    if (!actual) { main.innerHTML = '<section class="panel vacio-estado"><h3>No hay comisiones</h3><p>Creá una en Alumnos.</p></section>'; return; }
    cid = actual.id; sessionStorage.setItem('com', cid);
  }
  const r = await GET('/api/conoce' + (esDoc ? '?comision=' + cid : ''));
  const nom = r.comision.nombre;
  const quote = lista => lista.length ? `<div class="frases">${lista.map((t, i) => `<blockquote class="frase f${i % 4}">${esc(t)}</blockquote>`).join('')}</div>` : '<p class="muted small">Todavía nadie respondió.</p>';
  const cartas = (lista, vacio, cls) => lista.length ? `<ul class="cartas ${cls || ''}">${lista.map(it => `<li><b>${esc(it.nombre)}</b>${it.n > 1 ? `<span class="veces" title="${plural(it.n, 'persona lo eligió', 'personas lo eligieron')}">${it.n}</span>` : ''}</li>`).join('')}</ul>` : `<p class="muted small">${vacio}</p>`;
  const maxPal = Math.max(1, ...r.tiempoLibre.map(p => p.n));
  main.innerHTML = `
    <div class="page-head"><div><h1>Conocé la ${esc(nom)}</h1><p>${r.respondieron ? `${plural(r.respondieron, 'persona completó', 'personas completaron')} su perfil, de ${r.total}.` : 'Todavía nadie completó su perfil.'}</p></div>
      <div class="btn-row">${esDoc ? `<select class="input" id="cn-sel" style="margin:0;width:auto" aria-label="Comisión">${comisiones.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select>` : `<a class="btn ${r.miPerfil ? '' : 'primario'}" href="#/perfil">${r.miPerfil ? 'Editar mi perfil' : 'Completar mi perfil'}</a>`}</div></div>
    ${r.compas.length ? `<section class="panel"><div class="mapa-head"><h2>${esDoc ? 'Estudiantes' : 'Compañeros'} de la ${esc(nom)}</h2><span class="small muted">Tocá a alguien para ver su perfil</span></div>
      <div class="compas">${r.compas.map(p => `<button class="compa${p.yo ? ' yo' : ''}" data-compa="${p.id}">${avatarHTML(p.avatar, 52, 'estudiante', p.accesorio)}<span>${esc(p.yo ? 'Vos' : p.nombre)}</span></button>`).join('')}</div></section>` : ''}
    ${r.bloqueado ? `<section class="panel vacio-estado"><h3>El tablero se abre con ${r.minGrupo} perfiles completos</h3><p>${r.respondieron ? `Van ${r.respondieron} de ${r.minGrupo}. ` : ''}Hasta entonces no mostramos nada, para que nadie pueda adivinar qué contestó cada persona.</p><p>${esDoc ? 'Pediles a los estudiantes que completen su perfil desde la sección Perfil: tarda dos minutos.' : 'Completá tu perfil e invitá a tus compañeros.'}</p></section>` : `
    <h2 class="seccion-conoce">Quiénes somos</h2>
    <div class="conoce-grid">
      <section class="panel"><h3>Edades</h3>${privadoHTML(r.edades, r.minGrupo, d => columnasSVG(d))}</section>
      <section class="panel"><h3>De dónde somos</h3>${privadoHTML(r.ciudades, r.minGrupo, d => barrasH(d))}</section>
      <section class="panel"><h3>Con quién vivimos</h3>${privadoHTML(r.convivencia, r.minGrupo, d => segmentos(d))}
        <h3 style="margin-top:18px">Trabajamos además de estudiar</h3>${privadoHTML(r.trabaja, r.minGrupo, d => segmentos(d))}</section>
      <section class="panel"><h3>Primera vez en la materia</h3>${privadoHTML(r.primeraVez, r.minGrupo, d => segmentos(d))}
        <h3 style="margin-top:18px">Lenguajes que nos gustan</h3>${barrasH(r.lenguajes)}</section>
    </div>
    <h2 class="seccion-conoce">La carrera</h2>
    <div class="conoce-grid tres">
      <section class="panel"><h3>Por qué elegimos Sistemas</h3>${quote(r.frases.por_que)}</section>
      <section class="panel"><h3>Lo que más nos ilusiona</h3>${quote(r.frases.ilusion)}</section>
      <section class="panel"><h3>Qué esperamos de la materia</h3>${quote(r.frases.espera)}</section>
    </div>
    <h2 class="seccion-conoce">Tiempo libre</h2>
    <div class="conoce-grid">
      <section class="panel"><h3>En el tiempo libre…</h3>${r.tiempoLibre.length ? `<p class="nube">${r.tiempoLibre.map(p => `<span style="font-size:${(0.9 + p.n / maxPal * 1.1).toFixed(2)}rem" title="${plural(p.n, 'mención', 'menciones')}">${esc(p.palabra)}</span>`).join(' ')}</p>` : '<p class="muted small">Todavía nadie respondió.</p>'}</section>
      <section class="panel"><h3>¿Nos gustan los deportes?</h3>${segmentos(r.deportes.datos)}<h3 style="margin-top:18px">Los que más practicamos o miramos</h3>${barrasH(r.deporte)}</section>
      <section class="panel"><h3>Hinchadas</h3>${barrasH(r.equipos)}</section>
      <section class="panel"><h3>Géneros de películas</h3>${barrasH(r.generos.datos)}</section>
    </div>
    <h2 class="seccion-conoce">Pelis, música y libros</h2>
    <section class="panel"><h3>Lo último que vimos</h3>${cartas(r.series, 'Todavía nadie contó qué vio.', 'cartelera')}</section>
    <section class="panel" style="margin-top:18px"><h3>La biblioteca de la ${esc(nom)}</h3>
      ${r.libros.length ? `<div class="estante">${r.libros.map(l => `<div class="libro"><div class="tapa" style="--tapa:${TAPAS[hashColor(l.nombre, TAPAS.length)]}"><span>${esc(l.nombre)}</span></div>${l.n > 1 ? `<span class="veces">${plural(l.n, 'lector', 'lectores')}</span>` : ''}</div>`).join('')}</div>` : '<p class="muted small">Todavía nadie contó qué leyó.</p>'}</section>
    <div class="grid-2" style="margin-top:18px">
      <section class="panel"><h3>Lo que escuchamos</h3>${cartas(r.musica, 'Todavía nadie eligió un artista.')}</section>
      <section class="panel"><h3>Recomendaciones de la comisión</h3>${cartas(r.recomienda, 'Todavía no hay recomendaciones.')}</section>
    </div>`}`;
  const s = $('#cn-sel'); if (s) s.onchange = () => { location.hash = '#/comision/' + s.value; };
  $$('[data-compa]').forEach(b => b.onclick = () => (esDoc ? modalFichaAlumno(+b.dataset.compa) : modalCompa(+b.dataset.compa)).catch(errorToast));
}

/* ================= Reclamos (docentes) ================= */
let RECLAMOS_PEND = 0;
async function vistaReclamos() {
  const st = JSON.parse(sessionStorage.getItem('rec') || '{}');
  const estado = st.estado || 'pendiente', com = st.com || '', mios = !!st.mios;
  const [{ comisiones }, r] = await Promise.all([GET('/api/docente/comisiones'), GET(`/api/docente/reclamos?estado=${estado}&comision=${com}&mios=${mios ? 1 : ''}`)]);
  RECLAMOS_PEND = r.pendientes; pintarTopbar();
  const cuenta = Object.fromEntries(r.porComision.map(x => [x.id, x.n]));
  const guardar = cambios => { sessionStorage.setItem('rec', JSON.stringify({ estado, com, mios, ...cambios })); router(); };
  const pend = estado === 'pendiente';
  main.innerHTML = `
    <div class="page-head"><div><h1>Reclamos de puntos</h1><p>Los estudiantes piden los puntos que les dieron en clase. Revisá el motivo y aprobalos con un clic: se cargan solos en su historial.</p></div></div>
    <div class="filtros-rec">
      <div class="tabs" role="tablist">${[['pendiente', `Pendientes (${r.pendientes})`], ['aprobado', 'Aprobados'], ['rechazado', 'No aprobados']].map(([k, t]) => `<button role="tab" data-e="${k}" aria-selected="${k === estado}">${t}</button>`).join('')}</div>
      <select class="input" id="rec-com" aria-label="Comisión"><option value="">Todas las comisiones</option>${comisiones.map(c => `<option value="${c.id}" ${String(c.id) === String(com) ? 'selected' : ''}>${esc(c.nombre)}${cuenta[c.id] ? ` (${cuenta[c.id]})` : ''}</option>`).join('')}</select>
      <label class="check-linea"><input type="checkbox" id="rec-mios" ${mios ? 'checked' : ''}> Solo los que me nombran${r.paraMi ? ` (${r.paraMi})` : ''}</label>
    </div>
    <section class="panel" id="rec-body">
    ${!r.reclamos.length ? `<div class="vacio-estado"><h3>${pend ? 'No hay reclamos esperando' : 'No hay reclamos en esta lista'}</h3><p>${pend ? 'Cuando un estudiante reclame puntos de clase, aparece acá.' : 'Probá con otra comisión o quitá el filtro.'}</p></div>` : pend ? `
      <div class="barra-lote"><label class="check-linea"><input type="checkbox" id="rec-todos"> Seleccionar todos</label><span class="small muted" id="rec-sel">0 seleccionados</span>
        <button class="btn primario chico" id="lote-ok" disabled>Aprobar seleccionados</button><button class="btn chico" id="lote-no" disabled>No aprobar</button></div>
      <div class="tabla-scroll"><table class="tabla tabla-rec"><thead><tr><th></th><th>Estudiante</th><th>Qué hizo</th><th>Clase</th><th class="num">Puntos</th><th></th></tr></thead><tbody>
      ${r.reclamos.map(x => `<tr data-id="${x.id}">
        <td><input type="checkbox" class="rec-ck" aria-label="Seleccionar el reclamo de ${esc(x.nombre)}"></td>
        <td><span class="con-avatar">${avatarHTML(x.avatar, 30, 'estudiante')}<span>${esc(x.nombre)}<br><span class="small muted">${esc(x.legajo)} · ${esc(x.comision || 'sin comisión')}</span></span></span></td>
        <td>${esc(x.motivo)}<br><span class="small muted">${x.docente ? `Dice que se los dio ${x.para_mi ? '<b>vos</b>' : esc(x.docente)}` : 'No recuerda qué docente'} · pedido ${fmtFecha(x.created_at)}</span>
          ${x.ya_ese_dia ? `<br><span class="etiqueta pend">Ese día ya tenía ${signo(x.ya_ese_dia)} cargados</span>` : ''}</td>
        <td class="small">${esc(fmtFechaLarga(x.fecha_clase))}</td>
        <td class="num"><input class="input pts-rec" type="number" min="1" max="1000" value="${x.puntos}" aria-label="Puntos a aprobar"></td>
        <td><div class="btn-row nowrap"><button class="btn primario chico" data-ok>Aprobar</button><button class="btn chico" data-no>No</button></div></td></tr>`).join('')}
      </tbody></table></div>` : `
      <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Estudiante</th><th>Qué hizo</th><th>Clase</th><th class="num">Puntos</th><th>Revisó</th></tr></thead><tbody>
      ${r.reclamos.map(x => `<tr><td><span class="con-avatar">${avatarHTML(x.avatar, 28, 'estudiante')}<span>${esc(x.nombre)}<br><span class="small muted">${esc(x.comision || '')}</span></span></span></td>
        <td>${esc(x.motivo)}${x.respuesta ? `<br><span class="small muted">“${esc(x.respuesta)}”</span>` : ''}</td><td class="small">${esc(fmtFechaCorta(x.fecha_clase))}</td>
        <td class="num">${x.estado === 'aprobado' ? `<span class="monto pos">${signo(x.puntos_aprobados)}</span>${x.puntos_aprobados !== x.puntos ? `<br><span class="small muted">pidió ${x.puntos}</span>` : ''}` : `<span class="muted">${x.puntos}</span>`}</td>
        <td class="small">${esc(x.resuelto_por || '—')}<br><span class="muted">${x.resuelto_at ? fmtFecha(x.resuelto_at) : ''}</span></td></tr>`).join('')}</tbody></table></div>`}
    </section>`;
  $$('.filtros-rec .tabs button').forEach(b => b.onclick = () => guardar({ estado: b.dataset.e }));
  $('#rec-com').onchange = e => guardar({ com: e.target.value });
  $('#rec-mios').onchange = e => guardar({ mios: e.target.checked });
  if (!pend || !r.reclamos.length) return;

  const filas = () => $$('.tabla-rec tbody tr');
  const marcados = () => filas().filter(tr => $('.rec-ck', tr).checked);
  const refrescar = () => {
    const n = marcados().length;
    $('#rec-sel').textContent = plural(n, 'seleccionado', 'seleccionados');
    $('#lote-ok').disabled = $('#lote-no').disabled = !n;
    $('#rec-todos').checked = n && n === filas().length;
  };
  const resolver = async (trs, accion, respuesta) => {
    const items = trs.map(tr => ({ id: +tr.dataset.id, puntos: +$('.pts-rec', tr).value }));
    try {
      const res = await POST('/api/docente/reclamos/resolver', { accion, items, respuesta });
      toast(accion === 'aprobar' ? `${plural(res.cantidad, 'reclamo aprobado', 'reclamos aprobados')}: los puntos ya están cargados.` : `${plural(res.cantidad, 'reclamo marcado', 'reclamos marcados')} como no aprobado.`);
      if (res.omitidos) toast(`${plural(res.omitidos, 'reclamo ya lo había', 'reclamos ya los había')} revisado otro docente.`);
      router();
    } catch (e) { errorToast(e); }
  };
  const rechazar = trs => abrirModal(`<h2>No aprobar ${trs.length === 1 ? 'el reclamo' : plural(trs.length, 'reclamo', 'reclamos')}</h2>
    <p class="muted">El estudiante ve que no se aprobó. Si querés, contale por qué.</p>
    <form id="f-no" class="stack"><label class="campo">Motivo <span class="ayuda">Opcional</span><input class="input" name="resp" maxlength="160" placeholder="Ej.: Ese día no hubo puntos por participación"></label>
    <div class="btn-row"><button class="btn peligro">No aprobar</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button></div></form>`, b => {
    $('#f-no', b).onsubmit = e => { e.preventDefault(); cerrarModal(); resolver(trs, 'rechazar', e.target.resp.value); };
  });
  $$('.rec-ck').forEach(c => c.onchange = refrescar);
  $('#rec-todos').onchange = e => { filas().forEach(tr => { $('.rec-ck', tr).checked = e.target.checked; }); refrescar(); };
  filas().forEach(tr => { $('[data-ok]', tr).onclick = () => resolver([tr], 'aprobar'); $('[data-no]', tr).onclick = () => rechazar([tr]); });
  $('#lote-ok').onclick = () => resolver(marcados(), 'aprobar');
  $('#lote-no').onclick = () => rechazar(marcados());
}

/* Perfil de un compañero (lo que eligió mostrar). */
async function modalCompa(id) {
  const p = await GET('/api/compas/' + id);
  const grupos = [...new Set(p.respuestas.map(r => r.grupo))];
  abrirModal(`<div class="ficha-head">${avatarHTML(p.avatar, 96, 'estudiante', p.accesorio)}<div><h2>${esc(p.yo ? 'Tu perfil' : p.nombre)}</h2>
      <p class="rango-linea">${icono(p.rango.icono, 26)}<span><b>${esc(p.rango.nombre)}</b> · rango ${p.rango.nivel}</span></p></div></div>
    ${p.yo ? '<p class="small muted">Así te ve tu comisión. Elegís qué respuestas mostrar desde tu perfil.</p>' : ''}
    <h3>Insignias</h3>${p.insignias.length ? `<div class="insignias-fila">${p.insignias.map(i => `<span class="ins-mini" title="${esc(i.nombre)}: ${esc(i.desc)}">${icono(i.icono, 38)}<small>${esc(i.nombre)}</small></span>`).join('')}</div>` : '<p class="muted">Todavía ninguna.</p>'}
    ${p.respuestas.length ? grupos.map(g => `<h3>${esc(g)}</h3><dl class="perfil-resp">${p.respuestas.filter(r => r.grupo === g).map(r => `<dt>${esc(r.label)}</dt><dd>${esc(r.valor)}</dd>`).join('')}</dl>`).join('')
      : `<p class="muted" style="margin-top:14px">${p.yo ? 'Todavía no marcaste ninguna respuesta como visible.' : 'No eligió mostrar respuestas de su perfil.'}</p>`}
    <div class="btn-row">${p.yo ? '<a class="btn" href="#/perfil" onclick="cerrarModal()">Editar mi perfil</a>' : ''}<button class="btn primario" onclick="cerrarModal()">Cerrar</button></div>`);
}

/* Respuestas del perfil en la ficha docente: todas, con cuáles son visibles para la comisión. */
async function perfilEnFicha(id) {
  const { respuestas } = await GET(`/api/docente/alumnos/${id}/perfil`);
  if (!respuestas.length) return '<p class="muted">Todavía no completó su perfil.</p>';
  return `<dl class="perfil-resp">${respuestas.map(r => `<dt>${esc(r.label)}</dt><dd>${esc(r.valor)}${r.visible ? ' <span class="etiqueta proxima">visible</span>' : ''}</dd>`).join('')}</dl>`;
}
