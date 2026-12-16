/* Game Discreta — vistas del estudiante. */
'use strict';

/* ================= Inicio ================= */
async function vistaInicioAlumno() {
  const [r, an] = await Promise.all([GET('/api/alumno/resumen'), GET('/api/animo')]);
  pintarTopbar(r.retrosAbiertas);
  const sig = r.rango.siguiente;
  const terminadas = r.recorrido.filter(u => u.terminada_at).length;
  const actual = r.recorrido.find(u => !u.terminada_at);
  const m = r.juegosMes;
  const pa = r.proximoAccesorio;
  main.innerHTML = `
    <section class="animo-franja" id="animo"></section>
    ${r.perfil.respondidas < r.perfil.meta ? `<div class="aviso-perfil"><span>${icono('perfil', 40)}</span><span><b>${r.perfil.respondidas ? 'Terminá tu perfil' : 'Completá tu perfil'}</b><br><span class="small">Contanos de vos y aparecé en <a href="#/comision">Conocé la ${esc(USER.comision || 'comisión')}</a>. ${r.perfil.respondidas ? `Vas ${r.perfil.respondidas} de ${r.perfil.meta} para la insignia.` : 'Son dos minutos.'}</span></span><a class="btn chico" href="#/perfil">Completar</a></div>` : ''}
    ${r.retrosAbiertas ? `<div class="aviso-retro" style="margin-top:18px"><span><b>Hay una retrospectiva abierta.</b> Contanos cómo viene la cursada antes de que cierre.</span><a class="btn resaltado chico" href="#/retros">Participar</a></div>` : ''}
    <section class="panel hero-alumno" style="margin-top:18px">
      <div class="hero-top">
        <div class="hero-xp">
          <div class="hero-yo"><a href="#/perfil" class="hero-avatar" title="Editar tu avatar">${avatarHTML(USER.avatar, 104, 'estudiante', USER.accesorio)}</a>
          <div class="xp-num">${r.xp}<small>puntos</small></div></div>
          <div class="rango"><div class="sim" aria-hidden="true">${icono(r.rango.icono, 34)}</div>
            <div><b>${esc(r.rango.nombre)}</b><span class="small muted">Rango ${r.rango.nivel} de ${r.rangos.length}${sig ? ` · te faltan ${sig.min - r.xp} para ${esc(sig.nombre)}` : ' · rango máximo'}</span></div></div>
          <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(r.rango.progreso * 100)}" aria-label="Progreso al próximo rango"><i style="width:${(r.rango.progreso * 100).toFixed(1)}%"></i></div>
          ${pa ? `<p class="small muted" style="margin-top:8px">Con ${pa.puntos} puntos desbloqueás un accesorio nuevo para tu avatar: <b>${esc(pa.nombre)}</b>.</p>` : ''}
        </div>
        <div class="datos hero-datos">
          <div><b>${r.posicion ? r.posicion + 'º' : '—'}</b><span class="small muted">${r.posicion ? `de ${r.totalComision} en ${esc(USER.comision || 'tu comisión')}` : 'Sin comisión asignada'}</span></div>
          <div><b>${m.puntos}/${m.meta}</b><span class="small muted">puntos de juegos en ${esc(m.mes.split(' ')[0])}</span></div>
          <div><b>${r.juegoHoy.puntos}/${r.juegoHoy.tope}</b><span class="small muted">puntos de juegos hoy</span></div>
          <div class="btn-row"><a class="btn primario" href="#/juegos">Jugar</a><a class="btn" href="#/ranking">Ver el ranking</a></div>
        </div>
      </div>
      <div class="hero-recorrido">
        <div class="mapa-head"><h2>Recorrido de ${esc(USER.comision || 'tu comisión')}</h2><span class="small muted">${terminadas ? `${terminadas} de ${r.recorrido.length} unidades terminadas${actual ? ` · ahora: Unidad ${actual.numero}` : ''}` : 'La cátedra marca cada unidad cuando la terminan.'}</span></div>
        ${recorridoHTML(r.recorrido)}
      </div>
    </section>
    <div class="grid-2" style="margin-top:18px">
      <div class="stack">
        <section class="panel"><div class="mapa-head"><h2>Insignias</h2><span class="small muted">${r.insignias.filter(i => i.ganada).length} ganadas</span></div>${insigniasHTML(r.insignias)}</section>
      </div>
      <div class="stack">
        <section class="panel" id="reclamos-box">${reclamosAlumnoHTML(r.reclamos)}</section>
        <section class="panel"><h2>Tu lugar</h2>${tuLugarHTML(r.podio)}</section>
        ${r.actividades.length ? `<section class="panel"><h2>Próximas actividades</h2><ul class="lista-mov">${r.actividades.map(a => `<li><span>${icono('estrella', 28)}</span><span style="flex:1"><b>${esc(a.titulo)}</b>${a.descripcion ? `<br><span class="small muted">${esc(a.descripcion)}</span>` : ''}</span><span class="small muted">${esc(fmtFechaLarga(a.fecha))}</span></li>`).join('')}</ul></section>` : ''}
        <section class="panel"><h2>Últimos movimientos</h2>
          ${r.historial.length ? `<ul class="lista-mov">${r.historial.map(h => `
            <li><span><b>${esc(r.categorias[h.category] || h.category)}</b>${h.reason ? `<br><span class="small muted">${esc(h.reason)}</span>` : ''}</span>
            <span style="text-align:right"><span class="monto ${h.amount >= 0 ? 'pos' : 'neg'}">${signo(h.amount)}</span><br><span class="small muted">${fmtDia(h.created_at)}</span></span></li>`).join('')}</ul>`
          : '<p class="muted">Acá vas a ver cada punto que sumes. Empezá por un juego.</p>'}
        </section>
      </div>
    </div>`;
  pintarAnimo($('#animo'), an);
  conectarReclamosAlumno($('#reclamos-box'));
}

function tuLugarHTML(p) {
  if (!p.cerca.length) return '<p class="muted">Cuando la cátedra cargue tu comisión vas a ver tu lugar acá.</p>';
  const enPodio = p.top.some(t => t.yo);
  return `${p.top.length ? podioHTML(p.top) : '<p class="muted">Todavía nadie sumó puntos en tu comisión.</p>'}
    ${enPodio ? '<p class="small" style="margin-top:12px;text-align:center"><b>Estás en el podio.</b></p>' : `<p class="small muted" style="margin:16px 0 6px">Así estás vos:</p>
    <ul class="cerca">${p.cerca.map(f => `<li class="${f.yo ? 'yo' : ''}"><span class="pos">${f.posicion}º</span>${avatarHTML(f.avatar, 28, 'estudiante', f.accesorio)}<span class="n">${esc(f.yo ? 'Vos' : f.nombre)}</span><b>${f.puntos}</b></li>`).join('')}</ul>`}`;
}

/* Franja de ánimo: cómo te sentiste hoy, si fuiste a clase y las últimas 4 semanas. */
function pintarAnimo(box, an) {
  const reg = an.registro || { humor: null, clase: 0 };
  box.innerHTML = `
    <div class="animo-hoy">
      <div><h2>¿Cómo te sentiste hoy?</h2><p class="small muted">${esc(fmtFechaLarga(an.hoy))}. Solo lo ve la cátedra, para acompañar la cursada.</p></div>
      <div class="caras" role="group" aria-label="Cómo te sentiste hoy">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="cara-btn" data-h="${n}" aria-pressed="${reg.humor === n}" title="${HUMOR[n].nombre}">${cara(n, 40)}<span>${HUMOR[n].nombre}</span></button>`).join('')}</div>
      <label class="clase-toggle"><input type="checkbox" id="fui-clase" ${reg.clase ? 'checked' : ''}><span>Hoy fui a clase</span></label>
    </div>
    <div class="animo-historial">
      <div class="mapa-head"><span class="small"><b>Tus últimas 4 semanas</b></span><span class="small muted">${plural(an.totales.dias, 'día registrado', 'días registrados')} · ${plural(an.totales.clases, 'clase', 'clases')}</span></div>
      ${trackerHTML(an.ultimos, 28, an.hoy)}
      <p class="small muted leyenda">El color es cómo te sentiste; el punto marca los días que fuiste a clase.</p>
    </div>`;
  const guardar = async cambios => {
    try { await PUT('/api/animo', cambios); pintarAnimo(box, await GET('/api/animo')); toast('Guardado. ¡Gracias!'); } catch (e) { errorToast(e); }
  };
  $$('.cara-btn', box).forEach(b => b.onclick = () => guardar({ humor: reg.humor === +b.dataset.h ? null : +b.dataset.h }));
  $('#fui-clase', box).onchange = e => guardar({ clase: e.target.checked });
}

/* ================= Juegos ================= */
async function vistaJuegos(id) {
  if (id) return vistaJuego(id);
  const r = await GET('/api/juegos');
  const m = r.mes;
  main.innerHTML = `
    <div class="page-head"><div><h1>Juegos</h1><p>Cada respuesta correcta suma ${plural(r.porAcierto, 'punto')}, hasta ${r.tope} por día entre todos los juegos. Después podés seguir practicando sin sumar.</p></div></div>
    <div class="grid-2 juegos-top">
      <section class="panel meta-mes">
        <div class="mapa-head"><h2>Meta de ${esc(m.mes)}</h2><span class="small muted">Insignia del mes al llegar a ${m.meta} puntos</span></div>
        <div class="meta-num"><b>${m.puntos}</b><span>/ ${m.meta} puntos</span></div>
        <div class="barra"><i style="width:${Math.min(100, m.puntos / Math.max(1, m.meta) * 100)}%"></i></div>
        <div class="datos"><div><b>${m.preguntas}</b><span class="small muted">preguntas este mes</span></div><div><b>${m.preguntas ? Math.round(m.aciertos / m.preguntas * 100) : 0}%</b><span class="small muted">de aciertos</span></div></div>
        <p class="small muted" style="margin-top:10px">Hoy: ${r.puntosHoy}/${r.tope} puntos · racha actual: ${r.racha} correctas seguidas</p>
      </section>
      <section class="panel"><h2>Top del mes en tu comisión</h2>
        ${r.topMes.length ? `<ol class="mini-podio">${r.topMes.map((t, i) => `<li class="${t.yo ? 'yo' : ''}"><span class="p">${i + 1}</span>${avatarHTML(t.avatar, 28)}<span class="n">${esc(t.yo ? 'Vos' : t.nombre)}</span><b>${t.puntos}</b></li>`).join('')}</ol>` : '<p class="muted" style="margin-top:10px">Nadie jugó todavía este mes. Podés ser la primera persona.</p>'}
      </section>
    </div>
    ${r.unidades.map(u => {
      const js = r.juegos.filter(j => j.unidad === u.numero);
      if (!js.length) return '';
      return `<h2 class="nivel-juegos">${icono(ICONO_UNIDAD[u.numero], 30)} Unidad ${u.numero} · ${esc(u.nombre)}</h2><div class="juegos">${js.map(j => `
        <a class="juego${j.interactivo ? ' interactivo' : ''}" href="#/juegos/${esc(j.id)}">
          <span class="juego-top"><span class="unidad">${j.interactivo ? 'Interactivo' : 'Preguntas'}</span></span>
          <h3>${esc(j.nombre)}</h3><p>${esc(j.desc)}</p>
          <span class="hoy">${j.hoy.n ? `Hoy: ${j.hoy.ok} de ${j.hoy.n} bien` : 'Todavía no jugaste hoy'}</span></a>`).join('')}</div>`;
    }).join('')}`;
}

async function vistaJuego(id) {
  const info = await GET('/api/juegos');
  const j = info.juegos.find(x => x.id === id);
  if (!j) { location.hash = '#/juegos'; return; }
  const u = info.unidades.find(x => x.numero === j.unidad);
  let sesion = { bien: 0, total: 0 }, puntosHoy = info.puntosHoy, racha = info.racha, mes = info.mes;
  main.innerHTML = `<div class="pregunta"><div class="page-head"><div><a href="#/juegos" class="small">Volver a los juegos</a><h1 style="margin-top:6px">${esc(j.nombre)}</h1><p>Unidad ${j.unidad} · ${esc(u ? u.nombre : '')}</p></div>${icono(ICONO_UNIDAD[j.unidad], 56)}</div>
    <div class="marcador" id="marcador"></div><section class="panel" id="q"></section></div>`;
  const marcador = () => { $('#marcador').innerHTML = `<span>Esta sesión: <b>${sesion.bien}/${sesion.total}</b></span><span>Racha: <b>${racha}</b></span><span>Hoy: <b>${puntosHoy}/${info.tope}</b></span><span>Mes: <b>${mes.puntos}/${mes.meta}</b></span>`; };
  const nueva = async () => {
    marcador();
    const q = await POST(`/api/juegos/${id}/ronda`);
    const box = $('#q');
    const interactivo = ['lampara', 'pintar', 'camino'].includes(q.kind);
    box.innerHTML = `<p class="enunciado">${esc(q.prompt)}</p>
      ${q.formula ? `<div class="formula">${fmtExpr(q.formula)}</div>` : ''}
      ${interactivo ? '<div class="visual" id="vis-int"></div><div id="controles"></div>' : (q.visual ? `<div class="visual">${visualHTML(q.visual)}</div>` : '')}
      ${q.kind === 'choice'
        ? `<div class="opciones ${q.mono || q.options.some(o => /[∧∨→↔∪∩△·+~¬−]/.test(o)) ? 'largas' : ''}">${q.options.map(o => `<button class="btn opcion" data-v="${esc(o)}" aria-label="${esc(exprLeida(o))}">${fmtExpr(o)}</button>`).join('')}</div>`
        : q.kind === 'number' ? `<form class="resp-num" id="f-num"><input class="input" inputmode="decimal" autocomplete="off" name="r" aria-label="Tu respuesta" placeholder="Tu respuesta" required><button class="btn primario">Responder</button></form>` : ''}
      <div id="fb"></div>`;
    let enviado = false;
    const responder = async valor => {
      if (enviado) return; enviado = true;
      try {
        const res = await POST(`/api/juegos/ronda/${q.ronda}`, { respuesta: valor });
        sesion.total++; if (res.correcta) sesion.bien++;
        puntosHoy = res.puntosHoy; racha = res.racha; mes = res.mes; marcador();
        $$('.opcion', box).forEach(b => { b.disabled = true; if (b.dataset.v === res.respuesta) b.classList.add('correcta'); else if (b.dataset.v === valor) b.classList.add('incorrecta'); });
        $$('#controles button, #f-num input, #f-num button', box).forEach(x => { x.disabled = true; });
        const vis = $('#vis-int', box); if (vis) vis.classList.add('bloqueado');
        $('#fb', box).innerHTML = `<div class="feedback ${res.correcta ? 'ok' : 'mal'}">
          <b>${res.correcta ? (res.ganados ? `Correcto, +${res.ganados}` : 'Correcto') : (interactivo ? 'Todavía no' : `La respuesta era <span class="resp">${fmtExpr(res.respuesta)}</span>`)}</b>
          <p style="margin-top:4px">${fmtExpr(res.explicacion)}</p>
          ${res.correcta && !res.ganados ? '<p class="small muted" style="margin-top:4px">Ya llegaste al tope de puntos de hoy: seguís practicando sin sumar.</p>' : ''}</div>
          <div class="btn-row" style="margin-top:16px"><button class="btn primario" id="otra">Otra ${interactivo ? 'partida' : 'pregunta'}</button><a class="btn" href="#/juegos">Cambiar de juego</a></div>`;
        $('#otra').onclick = () => nueva().catch(errorToast);
        $('#otra').focus();
      } catch (e) { enviado = false; errorToast(e); }
    };
    if (q.kind === 'lampara') juegoLampara(box, q, responder);
    else if (q.kind === 'pintar') juegoPintar(box, q, responder);
    else if (q.kind === 'camino') juegoCamino(box, q, responder);
    $$('.opcion', box).forEach(b => b.onclick = () => responder(b.dataset.v));
    const fn = $('#f-num', box);
    if (fn) { fn.onsubmit = e => { e.preventDefault(); if (fn.r.value.trim()) responder(fn.r.value); }; fn.r.focus(); }
    else if ($('.opcion', box)) $('.opcion', box).focus();
  };
  await nueva();
}

/* Encendé la lámpara: tocar p, q, r (o una llave) cambia su valor. */
function juegoLampara(box, q, responder) {
  const env = { p: false, q: false, r: false };
  const c = q.visual.circuito;
  const pintar = () => {
    $('#vis-int', box).innerHTML = visLlaves(c, env);
    const prende = evalLlaves(c, env);
    $('#controles', box).innerHTML = `<div class="llaves-ctrl" role="group" aria-label="Valores de las variables">${['p', 'q', 'r'].map(v => `<button type="button" class="var-btn${env[v] ? ' v' : ' f'}" data-var="${v}" aria-pressed="${env[v]}">${v} = ${env[v] ? 'V' : 'F'}</button>`).join('')}</div>
      <p class="small muted estado-lampara" aria-live="polite">La lámpara está <b>${prende ? 'encendida' : 'apagada'}</b>. Una llave ¬p se cierra cuando p es F.</p>
      <div class="btn-row" style="justify-content:center;margin-top:12px"><button type="button" class="btn primario" id="comprobar">Comprobar</button></div>`;
    $$('.var-btn', box).forEach(b => b.onclick = () => { env[b.dataset.var] = !env[b.dataset.var]; pintar(); $(`.var-btn[data-var="${b.dataset.var}"]`, box).focus(); });
    $$('.llave-g', box).forEach(g => g.onclick = () => { env[g.dataset.var] = !env[g.dataset.var]; pintar(); });
    $('#comprobar', box).onclick = () => responder(['p', 'q', 'r'].map(v => `${v}=${env[v] ? 1 : 0}`).join(','));
  };
  pintar();
}

/* Pintá el Venn: tocar una zona la marca o desmarca. */
function juegoPintar(box, q, responder) {
  const marcadas = new Set();
  const pintar = () => {
    $('#vis-int', box).innerHTML = visPintar(q.visual.n, [...marcadas]);
    $$('.zona-click', box).forEach(z => z.addEventListener('click', () => { const r = +z.dataset.region; marcadas.has(r) ? marcadas.delete(r) : marcadas.add(r); pintar(); }));
  };
  $('#controles', box).innerHTML = `<p class="small muted" style="text-align:center">Tocá cada zona para pintarla o despintarla. También cuenta la zona de afuera de los círculos.</p>
    <div class="btn-row" style="justify-content:center;margin-top:12px"><button type="button" class="btn" id="limpiar">Borrar todo</button><button type="button" class="btn primario" id="comprobar">Comprobar</button></div>`;
  $('#limpiar', box).onclick = () => { marcadas.clear(); pintar(); };
  $('#comprobar', box).onclick = () => responder([...marcadas].sort((a, b) => a - b).join(','));
  pintar();
}

/* Camino mínimo: se arma la ruta tocando vértices vecinos; tocar el último lo saca. */
function juegoCamino(box, q, responder) {
  const v = q.visual;
  const ruta = ['A'];
  const peso = () => ruta.slice(1).reduce((s, x, i) => s + (v.edges.find(e => (e.a === ruta[i] && e.b === x) || (e.b === ruta[i] && e.a === x)) || { w: 0 }).w, 0);
  const tocar = id => {
    const ult = ruta[ruta.length - 1];
    if (id === ult && ruta.length > 1) ruta.pop();
    else if (!ruta.includes(id) && v.edges.some(e => (e.a === ult && e.b === id) || (e.b === ult && e.a === id))) ruta.push(id);
    else { toast(ruta.includes(id) ? 'Ese vértice ya está en el camino. Tocá el último para volver atrás.' : `${id} no es vecino de ${ult}.`); return; }
    pintar();
  };
  const pintar = () => {
    $('#vis-int', box).innerHTML = visCamino(v, ruta);
    $$('.vertice', box).forEach(g => { g.onclick = () => tocar(g.dataset.v); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(g.dataset.v); } }; });
    $('#controles', box).innerHTML = `<p class="ruta-actual" aria-live="polite">Camino: <b>${ruta.join(' → ')}</b> · peso <b>${peso()}</b></p>
      <div class="btn-row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" id="reiniciar">Empezar de nuevo</button><button type="button" class="btn primario" id="comprobar" ${ruta[ruta.length - 1] === 'F' ? '' : 'disabled'}>Comprobar</button></div>`;
    $('#reiniciar', box).onclick = () => { ruta.splice(1); pintar(); };
    $('#comprobar', box).onclick = () => responder(ruta.join(','));
  };
  pintar();
}

/* ================= Retros (estudiante) ================= */
const ESTADO_ACCION = { pendiente: 'Pendiente', en_marcha: 'Lo estamos haciendo', hecha: 'Hecho' };
async function vistaRetrosAlumno() {
  const { retros, acciones, puntosRetro } = await GET('/api/retros');
  const abiertas = retros.filter(r => r.estado === 'abierta');
  const proximas = retros.filter(r => r.estado === 'proxima');
  const cerradas = retros.filter(r => r.estado === 'cerrada');
  pintarTopbar(abiertas.filter(r => !r.participe).length);
  main.innerHTML = `
    <div class="page-head"><div><h1>Retrospectivas</h1><p>Un espacio corto para pensar cómo viene la cursada y decirle a la cátedra qué funciona y qué cambiarías. Se completan solo mientras están abiertas${puntosRetro ? ` y participar suma ${plural(puntosRetro, 'punto')}` : ''}.</p></div></div>
    <div id="retros-abiertas" class="stack">${abiertas.length ? '' : `<section class="panel vacio-estado"><h3>No hay retros abiertas ahora</h3><p>${proximas.length ? `La próxima abre el ${fmtFecha(proximas[proximas.length - 1].opens_at)}.` : 'Cuando la cátedra abra una, vas a verla acá y en el menú.'}</p></section>`}</div>
    ${acciones.length ? `<section class="panel" style="margin-top:18px"><h2>Lo que cambiamos a partir de las retros</h2>
      <ul class="acciones-lista">${acciones.map(a => `<li><span class="etiqueta ${a.estado === 'hecha' ? 'ok' : 'pend'}">${ESTADO_ACCION[a.estado]}</span><div><b>${esc(a.texto)}</b>${a.origen ? `<br><span class="small muted">Ustedes dijeron: “${esc(a.origen)}”</span>` : ''}</div></li>`).join('')}</ul></section>` : ''}
    ${cerradas.length ? `<h2 style="margin:30px 0 12px">Anteriores</h2><div class="stack">${cerradas.map(r => `
      <section class="panel"><div class="retro-head"><div><h3>${esc(r.titulo)}</h3><p class="small muted">${esc(r.formatoNombre)} · cerró el ${fmtFecha(r.closes_at)}</p></div>
      <span class="etiqueta ${r.participe ? 'ok' : 'cerrada'}">${r.participe ? 'Participaste' : 'No participaste'}</span></div>
      ${r.resultados ? `<div class="columnas">${r.columnas.map(([k, t]) => { const its = r.resultados.items.filter(i => i.columna === k); return `<div class="columna"><h3>${esc(t)}<span class="muted">${its.length}</span></h3>${its.map(i => `<div class="nota">${esc(i.texto)}</div>`).join('') || '<p class="small muted">Sin comentarios.</p>'}</div>`; }).join('')}</div>` : ''}
      </section>`).join('')}</div>` : ''}`;
  const cont = $('#retros-abiertas');
  for (const r of abiertas) { const s = document.createElement('section'); s.className = 'panel'; cont.appendChild(s); pintarRetroAbierta(s, r); }
  arrancarRelojes(() => setTimeout(router, 800));
}
function pintarRetroAbierta(s, r) {
  s.innerHTML = `
    <div class="retro-head"><div><h2>${esc(r.titulo)}</h2><p class="small muted" style="margin-top:4px">${esc(r.formatoNombre)} · ${r.anonima ? 'Anónima: la cátedra no ve quién escribió cada comentario' : 'Con nombre'}</p></div>
      <div style="text-align:right"><span class="small muted">Cierra en</span><div class="reloj" data-cierra="${esc(r.closes_at)}"></div></div></div>
    <details class="metodo"><summary>Cómo funciona esta retro</summary><p><b>Cómo se hace:</b> ${esc(r.como)}</p><p><b>Para qué sirve:</b> ${esc(r.para)}</p></details>
    <div class="columnas">${r.columnas.map(([k, t]) => `<div class="columna"><h3>${esc(t)}</h3>
      ${r.mias.filter(m => m.columna === k).map(m => `<div class="nota tiene-borrar">${esc(m.texto)}<button data-borrar="${m.id}" aria-label="Borrar comentario">×</button></div>`).join('')}
      <form class="agregar-nota" data-col="${esc(k)}"><textarea class="input" maxlength="280" placeholder="Escribí algo…" aria-label="${esc(t)}"></textarea><button class="btn chico">Agregar</button></form></div>`).join('')}</div>
    <p class="small muted" style="margin-top:12px">${r.participe ? 'Ya participaste. Podés agregar o borrar tus comentarios hasta que cierre.' : 'Tus comentarios se guardan al tocar Agregar.'}</p>`;
  const recargar = async () => { const { retros } = await GET('/api/retros'); const nr = retros.find(x => x.id === r.id); if (nr && nr.estado === 'abierta') pintarRetroAbierta(s, nr); else router(); };
  $$('.agregar-nota', s).forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const ta = $('textarea', f);
    if (!ta.value.trim()) return;
    try { const res = await POST(`/api/retros/${r.id}/items`, { columna: f.dataset.col, texto: ta.value }); await recargar(); toast(res.primera && res.puntos ? `Comentario agregado. +${res.puntos} por participar.` : 'Comentario agregado.'); } catch (ex) { errorToast(ex); }
  });
  $$('[data-borrar]', s).forEach(b => b.onclick = async () => { try { await DEL(`/api/retros/${r.id}/items/${b.dataset.borrar}`); await recargar(); } catch (e) { errorToast(e); } });
}
