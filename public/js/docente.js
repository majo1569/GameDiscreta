/* Game Discreta — vistas de la cátedra. */
'use strict';

const comisionGuardada = comisiones => {
  const s = sessionStorage.getItem('com');
  return comisiones.some(c => String(c.id) === s) ? s : (comisiones[0] ? String(comisiones[0].id) : '');
};
const sinComisiones = () => { main.innerHTML = `<section class="panel vacio-estado"><h3>Primero creá una comisión</h3><p style="margin-top:12px"><a class="btn primario" href="#/alumnos">Ir a Alumnos</a></p></section>`; };

/* ================= Panel ================= */
async function vistaPanel() {
  const r = await GET('/api/docente/resumen');
  RECLAMOS_PEND = r.reclamosPendientes; pintarTopbar();
  main.innerHTML = `
    <div class="page-head"><div><h1>Hola, ${esc(USER.nombre)}</h1><p>${plural(r.comisiones.length, 'comisión', 'comisiones')} · ${r.comisiones.reduce((s, c) => s + c.alumnos, 0)} estudiantes</p></div>
      <div class="btn-row"><a class="btn" href="#/actividades">Registrar actividad</a><a class="btn" href="#/retros">Abrir una retro</a><a class="btn primario" href="#/puntos">Dar puntos</a></div></div>
    ${r.reclamosPendientes ? `<div class="aviso-reclamos"><span><b>${plural(r.reclamosPendientes, 'reclamo de puntos espera', 'reclamos de puntos esperan')} tu OK.</b> Son puntos que los estudiantes dicen haber ganado en clase.</span><a class="btn primario chico" href="#/reclamos">Revisar</a></div>` : ''}
    ${r.retrosAbiertas.map(x => `<div class="aviso-retro" style="margin-bottom:14px"><span><b>${esc(x.titulo)}</b> está abierta · cierra en <span class="reloj" style="color:#fff;font-size:1rem" data-cierra="${esc(x.closes_at)}"></span></span><a class="btn resaltado chico" href="#/retros">Ver respuestas</a></div>`).join('')}
    ${r.comisiones.length ? `<div class="comisiones-cards">${r.comisiones.map(c => `
      <section class="panel"><div class="mapa-head"><h2>${esc(c.nombre)}</h2><a class="small" href="#/alumnos/${c.id}">Ver alumnos</a></div>
      <p class="small muted" style="margin-top:4px">${plural(c.alumnos, 'estudiante')} · ${c.activados} ya ingresaron</p>
      <div class="kpis">
        <div><span class="small muted">Recorrido</span><b>${c.unidades}/${r.unidadesTotal}</b><span class="small muted">unidades</span></div>
        <div><span class="small muted">Ánimo hoy</span>${c.hoy.registros ? `<span class="kpi-cara">${cara(Math.round(c.hoy.promedio), 26)}<b>${String(c.hoy.promedio).replace('.', ',')}</b></span><span class="small muted">${plural(c.hoy.registros, 'registro')} · ${c.hoy.clase} en clase</span>` : '<b>—</b><span class="small muted">sin registros</span>'}</div>
        <div><span class="small muted">Juegos en ${esc(r.mes.split(' ')[0])}</span><b>${c.juegosMes.preguntas}</b><span class="small muted">${plural(c.juegosMes.jugadores, 'estudiante')}</span></div>
      </div>
      <p class="small card-links">${c.reclamos ? `<a href="#/reclamos" class="etiqueta pend">${plural(c.reclamos, 'reclamo', 'reclamos')}</a> ` : ''}<a href="#/comision/${c.id}">Conocé la ${esc(c.nombre)}</a> <span class="muted">· ${plural(c.perfiles, 'perfil', 'perfiles')}</span></p>
      ${c.podio.length && c.podio[0].puntos > 0 ? `<ol class="mini-podio">${c.podio.map(p => `<li><span class="p">${p.posicion}</span>${avatarHTML(p.avatar, 28, 'estudiante', p.accesorio)}<span class="n">${esc(p.nombre)}</span><b>${p.puntos}</b></li>`).join('')}</ol>` : '<p class="small muted" style="margin-top:12px">Sin puntos todavía.</p>'}
      </section>`).join('')}</div>`
      : `<section class="panel vacio-estado"><h3>Empezá creando una comisión</h3><p>Después vas a poder importar el CSV de inscriptos.</p><p style="margin-top:16px"><a class="btn primario" href="#/alumnos">Crear comisión</a></p></section>`}
    <div class="grid-2" style="margin-top:18px">
      <section class="panel"><div class="mapa-head"><h2>Próximas actividades</h2><a class="small" href="#/actividades">Ver todas</a></div>
        ${r.actividades.length ? `<ul class="lista-mov">${r.actividades.map(a => `<li><span><b>${esc(a.titulo)}</b><br><span class="small muted">${esc(a.comision || 'Todas las comisiones')}</span></span><span class="small muted">${esc(fmtFechaLarga(a.fecha))}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin-top:10px">No hay actividades planificadas.</p>'}</section>
      <section class="panel"><div class="mapa-head"><h2>Acciones de las retros</h2><a class="small" href="#/retros/acciones">Ver acciones</a></div>
        <p class="muted" style="margin-top:10px">${r.accionesPendientes ? `${plural(r.accionesPendientes, 'acción pendiente o en marcha', 'acciones pendientes o en marcha')}.` : 'No hay acciones pendientes.'}</p></section>
    </div>`;
  arrancarRelojes();
}

/* ================= Alumnos (comisiones) ================= */
async function vistaAlumnos(selId) {
  const { comisiones } = await GET('/api/docente/comisiones');
  const actual = comisiones.find(c => String(c.id) === String(selId)) || comisiones.find(c => String(c.id) === sessionStorage.getItem('com')) || comisiones[0];
  if (actual) sessionStorage.setItem('com', actual.id);
  main.innerHTML = `
    <div class="page-head"><div><h1>Alumnos</h1><p>Comisiones, estudiantes, ánimo y contraseñas.</p></div>
      <button class="btn primario" id="nueva-com">Nueva comisión</button></div>
    ${comisiones.length ? `<div class="com-tabs" role="tablist" aria-label="Comisiones">${comisiones.map(c => `<button role="tab" data-id="${c.id}" aria-selected="${actual && c.id === actual.id}">${esc(c.nombre)} <span class="cuenta">${c.alumnos}</span></button>`).join('')}</div>
      <div class="stack"><section class="panel" id="com-animo"></section><section class="panel" id="com-detalle"></section></div>`
      : `<section class="panel vacio-estado"><h3>No hay comisiones</h3><p>Creá la primera, por ejemplo "1K1".</p></section>`}`;
  $('#nueva-com').onclick = () => modalComision();
  $$('.com-tabs button').forEach(b => b.onclick = () => { location.hash = '#/alumnos/' + b.dataset.id; });
  if (actual) await Promise.all([detalleComision(actual, comisiones), animoComision(actual)]);
}
function modalComision(c) {
  abrirModal(`<h2>${c ? 'Editar comisión' : 'Nueva comisión'}</h2>
    <form id="f-com" class="stack"><label class="campo">Nombre<input class="input" name="nombre" required maxlength="60" value="${esc(c ? c.nombre : '')}" placeholder="Ej.: 1K1"></label>
    <label class="campo">Descripción <span class="ayuda">Opcional: turno, aula, docentes a cargo.</span><input class="input" name="descripcion" maxlength="200" value="${esc(c ? c.descripcion : '')}"></label>
    <div class="btn-row"><button class="btn primario">${c ? 'Guardar cambios' : 'Crear comisión'}</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button>${c ? '<button type="button" class="btn peligro" id="borrar-com" style="margin-left:auto">Eliminar</button>' : ''}</div></form>`, b => {
    $('#f-com', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try {
        if (c) { await PATCH('/api/docente/comisiones/' + c.id, { nombre: f.nombre.value, descripcion: f.descripcion.value }); toast('Comisión actualizada.'); cerrarModal(); router(); }
        else { const { id } = await POST('/api/docente/comisiones', { nombre: f.nombre.value, descripcion: f.descripcion.value }); toast('Comisión creada.'); cerrarModal(); location.hash = '#/alumnos/' + id; }
      } catch (ex) { errorToast(ex); }
    };
    const bc = $('#borrar-com', b);
    if (bc) bc.onclick = async () => { if (!confirm(`¿Eliminar la comisión ${c.nombre}? Solo se puede si no tiene estudiantes.`)) return; try { await DEL('/api/docente/comisiones/' + c.id); cerrarModal(); toast('Comisión eliminada.'); location.hash = '#/alumnos'; } catch (ex) { errorToast(ex); } };
  });
}
async function animoComision(c) {
  const { dias, hoy } = await GET(`/api/docente/comisiones/${c.id}/animo`);
  const box = $('#com-animo');
  const m = Object.fromEntries(dias.map(d => [d.fecha, d]));
  const base = new Date(hoy + 'T12:00:00');
  const fechas = Array.from({ length: 14 }, (_, i) => new Date(base.getTime() - (13 - i) * 86400e3).toISOString().slice(0, 10));
  const maxClase = Math.max(1, ...dias.map(d => d.clase || 0));
  box.innerHTML = `<div class="mapa-head"><h2>Ánimo y asistencia de ${esc(c.nombre)}</h2><span class="small muted">Últimas 2 semanas · lo registra cada estudiante</span></div>
    <div class="animo-chart" role="img" aria-label="Ánimo promedio y cantidad de estudiantes que marcaron que fueron a clase en los últimos 14 días">
      ${fechas.map(f => { const d = m[f]; const h = d && d.promedio ? Math.round(d.promedio) : 0;
        return `<div class="dia${f === hoy ? ' hoy' : ''}" title="${esc(fmtFechaLarga(f))}: ${d && d.promedio ? `ánimo ${String(d.promedio).replace('.', ',')} (${d.registros})` : 'sin registros'}${d && d.clase ? `, ${d.clase} en clase` : ''}">
          <span class="barra-clase" style="height:${d && d.clase ? Math.max(6, d.clase / maxClase * 54) : 0}px"></span>
          <span class="cara-dia">${h ? cara(h, 22) : '<span class="sin">·</span>'}</span><span class="f">${fmtFechaCorta(f)}</span></div>`; }).join('')}
    </div><p class="small muted leyenda">La cara es el ánimo promedio del día; la barra azul, cuántos marcaron que fueron a clase.</p>`;
}
async function detalleComision(c, comisiones) {
  const { alumnos } = await GET(`/api/docente/comisiones/${c.id}/alumnos`);
  const box = $('#com-detalle');
  const pendientes = alumnos.filter(a => a.must_change).length;
  box.innerHTML = `
    <div class="mapa-head"><div><h2>${esc(c.nombre)}</h2><p class="small muted" style="margin-top:4px">${c.descripcion ? esc(c.descripcion) + ' · ' : ''}${plural(alumnos.length, 'estudiante')}${pendientes ? ` · ${pendientes} sin primer ingreso` : ''}</p></div>
      <div class="btn-row"><a class="btn" href="#/comision/${c.id}">Conocé la comisión</a><button class="btn primario" id="importar">Importar CSV</button><button class="btn" id="agregar">Agregar uno</button><button class="btn chico" id="editar-com">Editar</button></div></div>
    ${alumnos.length ? `<div class="btn-row" style="margin-top:14px"><input class="input" id="buscar" placeholder="Buscar por nombre o legajo" style="margin:0;max-width:320px"></div>
    <div class="tabla-scroll" style="margin-top:10px"><table class="tabla"><thead><tr><th>Estudiante</th><th>Estado</th><th class="num">Puntos</th><th>Ánimo</th><th class="num">Clases</th><th class="num">Juegos del mes</th><th></th></tr></thead>
    <tbody>${alumnos.map(a => `<tr data-q="${esc((a.legajo + ' ' + a.nombre + ' ' + (a.alias || '')).toLowerCase())}">
      <td><span class="con-avatar">${avatarHTML(a.avatar, 28, 'estudiante', a.accesorio)}<span>${esc(a.nombre)}<br><span class="small muted">${esc(a.legajo)}${a.alias ? ' · ' + esc(a.alias) : ''}</span></span></span></td>
      <td>${!a.activo ? '<span class="etiqueta">Desactivado</span>' : a.must_change ? '<span class="etiqueta pend">Sin primer ingreso</span>' : `<span class="etiqueta ok">Activo</span>`}</td>
      <td class="num"><b>${a.puntos}</b>${a.posicion ? `<br><span class="small muted">${a.posicion}º</span>` : ''}</td>
      <td>${a.ultimo_humor ? cara(a.ultimo_humor, 24) : '<span class="muted">—</span>'}</td>
      <td class="num">${a.clases}</td><td class="num">${a.preguntas_mes}</td>
      <td style="text-align:right;white-space:nowrap"><button class="btn chico" data-acc="ver" data-id="${a.id}">Ver</button> <button class="btn chico" data-acc="clave" data-id="${a.id}">Contraseña</button> <button class="btn chico" data-acc="mas" data-id="${a.id}">Editar</button></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="vacio-estado"><h3>Esta comisión no tiene estudiantes</h3><p>Importá un CSV con dos columnas: legajo y nombre. Todos entran con la contraseña inicial común y la cambian la primera vez.</p></div>`}`;
  $('#editar-com').onclick = () => modalComision(c);
  $('#importar').onclick = () => modalImportar(c);
  $('#agregar').onclick = () => modalAgregarAlumno(c);
  const bus = $('#buscar');
  if (bus) bus.oninput = () => { const q = bus.value.toLowerCase(); $$('tbody tr', box).forEach(tr => { tr.hidden = !tr.dataset.q.includes(q); }); };
  $$('[data-acc]', box).forEach(b => b.onclick = () => {
    const a = alumnos.find(x => String(x.id) === b.dataset.id);
    if (b.dataset.acc === 'ver') modalFichaAlumno(a.id);
    else if (b.dataset.acc === 'clave') modalClave(a);
    else modalAlumno(a, c, comisiones);
  });
}
function modalClave(u) {
  abrirModal(`<h2>Contraseña de ${esc(u.nombre)}</h2><p class="muted">Usuario: <b>${esc(u.legajo)}</b></p>
    <section class="opcion-clave"><h3>Blanquear</h3><p class="small muted">Vuelve a la contraseña inicial común y le pide que la cambie al entrar.</p><button class="btn primario" id="blanquear" style="margin-top:10px">Blanquear contraseña</button></section>
    <form class="opcion-clave" id="f-asignar"><h3>Asignar una contraseña</h3>
      <label class="campo">Nueva contraseña<input class="input" name="clave" minlength="6" required autocomplete="off"></label>
      <label class="check" style="margin-top:10px"><input type="checkbox" name="pedir" checked> Pedirle que la cambie al entrar</label>
      <button class="btn" style="margin-top:10px">Asignar contraseña</button></form>
    <div class="btn-row"><button class="btn" onclick="cerrarModal()">Cerrar</button></div>`, b => {
    $('#blanquear', b).onclick = async () => {
      try { const r = await POST(`/api/docente/usuarios/${u.id}/blanquear`); abrirModal(`<h2>Contraseña blanqueada</h2><p>${esc(r.nombre)} entra con el usuario <b>${esc(r.legajo)}</b> y la contraseña inicial <b class="credenciales">${esc(r.clave)}</b>. Al entrar se le va a pedir una nueva.</p><div class="btn-row"><button class="btn primario" onclick="cerrarModal()">Listo</button></div>`); router(null, true); }
      catch (e) { errorToast(e); }
    };
    $('#f-asignar', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { await POST(`/api/docente/usuarios/${u.id}/clave`, { clave: f.clave.value, pedirCambio: f.pedir.checked }); cerrarModal(); toast('Contraseña asignada.'); router(); }
      catch (ex) { errorToast(ex); }
    };
  });
}
function modalAlumno(a, c, comisiones) {
  abrirModal(`<h2>${esc(a.nombre)}</h2><p class="muted">Legajo ${esc(a.legajo)} · ${a.puntos} puntos${a.last_login ? ' · último ingreso ' + fmtFecha(a.last_login) : ''}</p>
    <form id="f-al" class="stack"><label class="campo">Nombre<input class="input" name="nombre" value="${esc(a.nombre)}" maxlength="120"></label>
    <label class="campo">Comisión<select class="input" name="comision">${comisiones.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" name="activo" ${a.activo ? 'checked' : ''}> Usuario activo (si lo desactivás, no puede ingresar ni aparece en el ranking)</label>
    <div class="btn-row"><button class="btn primario">Guardar</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button><button type="button" class="btn peligro" id="eliminar-al" style="margin-left:auto">Eliminar</button></div></form>`, b => {
    $('#f-al', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { await PATCH('/api/docente/usuarios/' + a.id, { nombre: f.nombre.value, comision_id: +f.comision.value, activo: f.activo.checked }); cerrarModal(); toast('Cambios guardados.'); router(); } catch (ex) { errorToast(ex); }
    };
    $('#eliminar-al', b).onclick = async () => {
      if (!confirm(`¿Eliminar a ${a.nombre}? Se borran también sus puntos, su ánimo y su historial. No se puede deshacer.`)) return;
      try { await DEL('/api/docente/usuarios/' + a.id); cerrarModal(); toast('Estudiante eliminado.'); router(); } catch (ex) { errorToast(ex); }
    };
  });
}
async function modalFichaAlumno(id) {
  const d = await GET('/api/docente/alumnos/' + id);
  const a = d.alumno;
  abrirModal(`<div class="ficha-head">${avatarHTML(a.avatar, 84, 'estudiante', a.accesorio)}<div><h2>${esc(a.nombre)}</h2><p class="muted">${esc(a.legajo)}${a.alias ? ' · apodo ' + esc(a.alias) : ''}${a.last_login ? ' · último ingreso ' + fmtFecha(a.last_login) : ' · todavía no ingresó'}</p></div></div>
    <div class="datos ficha-datos"><div><b>${d.puntos}</b><span class="small muted">puntos · ${esc(d.rango)}</span></div><div><b>${d.posicion ? d.posicion + 'º' : '—'}</b><span class="small muted">de ${d.totalComision}</span></div>
      <div><b>${d.animoTotales.clases}</b><span class="small muted">clases marcadas</span></div><div><b>${d.animoTotales.promedio ? String(d.animoTotales.promedio).replace('.', ',') : '—'}</b><span class="small muted">ánimo promedio</span></div>
      <div><b>${d.juegos.n}</b><span class="small muted">preguntas (${d.juegos.n ? Math.round(d.juegos.ok / d.juegos.n * 100) : 0}% bien)</span></div><div><b>${d.retros}</b><span class="small muted">retros</span></div></div>
    <h3>Ánimo de las últimas 6 semanas</h3>${trackerHTML(d.animo, 42)}
    <h3>Insignias</h3>${d.insignias.length ? `<div class="insignias-fila">${d.insignias.map(i => `<span title="${esc(i.nombre)}: ${esc(i.desc)}">${icono(i.icono, 34)}</span>`).join('')}</div>` : '<p class="muted">Todavía ninguna.</p>'}
    <h3>Su perfil</h3><div id="ficha-perfil"><p class="muted small">Cargando…</p></div>
    <h3>Historial de puntos</h3>${d.historial.length ? `<div class="tabla-scroll" style="max-height:260px"><table class="tabla"><tbody>${d.historial.map(h => `<tr><td class="small">${fmtFecha(h.created_at)}</td><td class="small">${esc(d.categorias[h.category] || h.category)}</td><td class="small">${esc(h.reason)}${h.docente ? `<br><span class="muted">por ${esc(h.docente)}</span>` : ''}</td><td class="num"><span class="monto ${h.amount >= 0 ? 'pos' : 'neg'}">${signo(h.amount)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Sin movimientos.</p>'}
    <div class="btn-row"><button class="btn primario" onclick="cerrarModal()">Cerrar</button></div>`);
  perfilEnFicha(id).then(h => { const b = $('#ficha-perfil'); if (b) b.innerHTML = h; }).catch(() => {});
}
function modalAgregarAlumno(c) {
  abrirModal(`<h2>Agregar estudiante a ${esc(c.nombre)}</h2>
    <form id="f-add" class="form-grid"><label class="campo">Legajo<input class="input" name="legajo" required maxlength="20"></label>
    <label class="campo">Nombre<input class="input" name="nombre" required maxlength="120" placeholder="Apellido, Nombre"></label>
    <div class="btn-row full"><button class="btn primario">Crear usuario</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button></div></form>`, b => {
    $('#f-add', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try { const r = await POST('/api/docente/alumnos', { legajo: f.legajo.value, nombre: f.nombre.value, comision_id: c.id }); abrirModal(`<h2>Usuario creado</h2><p>${esc(r.nombre)} entra con el usuario <b>${esc(r.legajo)}</b> y la contraseña inicial <b class="credenciales">${esc(r.clave)}</b>.</p><div class="btn-row"><button class="btn primario" onclick="cerrarModal()">Listo</button></div>`); router(null, true); }
      catch (ex) { errorToast(ex); }
    };
  });
}
const aBase64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const ESTADO_IMPORT = { nuevo: ['ok', 'Nuevo'], 'ya-esta': ['', 'Ya está'], otra: ['pend', 'Se mueve'], docente: ['no', 'Es docente'] };
function modalImportar(c) {
  abrirModal(`<h2>Importar inscriptos a ${esc(c.nombre)}</h2>
    <p class="muted">Subí el listado tal como lo descargás del sistema (<b>.xlsx</b>) o un <b>.csv</b>. Se toman solo las columnas de legajo y alumno; los títulos de arriba y las notas se ignoran.</p>
    <label class="campo">Archivo<input class="input" type="file" accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" id="csv-file"></label>
    <div id="csv-preview"></div>
    <p class="small muted">Todos entran con su legajo y la contraseña inicial común (se cambia en Ajustes) y deben cambiarla la primera vez. Si un legajo ya existe, se actualiza su nombre y su comisión, sin tocar su contraseña ni sus puntos.</p>
    <div class="btn-row"><button class="btn primario" id="csv-go" disabled>Importar</button><button class="btn" onclick="cerrarModal()">Cancelar</button></div>`, b => {
    let cuerpo = null;
    const prev = $('#csv-preview', b), go = $('#csv-go', b);
    $('#csv-file', b).onchange = async e => {
      const file = e.target.files[0]; cuerpo = null; go.disabled = true;
      if (!file) { prev.innerHTML = ''; return; }
      prev.innerHTML = '<p class="small muted">Leyendo el archivo…</p>';
      try {
        const buf = await file.arrayBuffer();
        const nombre = file.name.toLowerCase();
        if (nombre.endsWith('.xls')) throw new Error('Es un archivo .xls viejo: abrilo en Excel y guardalo como .xlsx o .csv.');
        if (nombre.endsWith('.xlsx') || new Uint8Array(buf.slice(0, 2)).join() === '80,75') cuerpo = { xlsx: aBase64(buf) };
        else {
          let texto = new TextDecoder('utf-8').decode(buf);
          if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(buf); // CSV guardado desde Excel
          cuerpo = { csv: texto };
        }
        const r = await POST(`/api/docente/comisiones/${c.id}/importar/vista-previa`, cuerpo);
        const extra = [r.info.materia ? `Materia: <b>${esc(r.info.materia)}</b>` : '', r.info.comision ? `Comisión en el archivo: <b>${esc(r.info.comision)}</b>` : ''].filter(Boolean).join(' · ');
        prev.innerHTML = `${extra ? `<p class="small" style="margin-top:6px">${extra}</p>` : ''}
          <p style="margin:10px 0 6px"><b>${plural(r.total, 'estudiante encontrado', 'estudiantes encontrados')}</b>: ${plural(r.nuevos, 'nuevo', 'nuevos')}${r.yaEstan ? ` · ${r.yaEstan} ya en ${esc(c.nombre)}` : ''}${r.deOtra ? ` · <b>${r.deOtra} se mueven desde otra comisión</b>` : ''}</p>
          ${r.total ? `<div class="tabla-scroll" style="max-height:230px"><table class="tabla"><thead><tr><th>Fila</th><th>Legajo</th><th>Nombre</th><th></th></tr></thead><tbody>${r.filas.map(f => { const [cl, t] = ESTADO_IMPORT[f.estado]; return `<tr><td class="small muted">${f.linea}</td><td>${esc(f.legajo)}</td><td>${esc(f.nombre)}</td><td><span class="etiqueta ${cl}">${t}${f.otra ? ' desde ' + esc(f.otra) : ''}</span></td></tr>`; }).join('')}</tbody></table></div>` : ''}
          ${r.errores.length ? `<details ${r.total ? '' : 'open'} style="margin-top:8px"><summary class="small"><b style="color:var(--falso)">${plural(r.errores.length, 'fila no se va a importar', 'filas no se van a importar')}</b></summary><ul class="small">${r.errores.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
        go.disabled = !r.total;
        go.textContent = r.total ? `Importar ${plural(r.total, 'estudiante', 'estudiantes')}` : 'Importar';
      } catch (ex) { prev.innerHTML = `<p class="error-msg">${esc(ex.message)}</p>`; }
    };
    go.onclick = async () => {
      if (!cuerpo) return;
      go.disabled = true; go.textContent = 'Importando…';
      try {
        const r = await POST(`/api/docente/comisiones/${c.id}/importar`, cuerpo);
        abrirModal(`<h2>Importación terminada</h2>
          <p>${plural(r.creados.length, 'usuario nuevo', 'usuarios nuevos')} · ${plural(r.actualizados.length, 'actualizado', 'actualizados')}${r.errores.length ? ` · <b style="color:var(--falso)">${plural(r.errores.length, 'fila con error', 'filas con error')}</b>` : ''}</p>
          ${r.errores.length ? `<details open><summary><b>Filas que no se importaron</b></summary><ul class="small">${r.errores.map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}
          ${r.creados.length ? `<p>Cada estudiante entra con su <b>legajo</b> y la contraseña inicial <b class="credenciales">${esc(r.clave)}</b>. Al entrar por primera vez se le pide una propia.</p>` : ''}
          <div class="btn-row">${r.creados.length ? '<button class="btn" id="cred-csv">Descargar lista</button>' : ''}<button class="btn primario" onclick="cerrarModal()">Listo</button></div>`, b2 => {
          const x = $('#cred-csv', b2);
          if (x) x.onclick = () => descargar(`usuarios-${c.nombre.replace(/[^\w-]+/g, '_')}.csv`, ['usuario;nombre;contrasena_inicial;sitio'].concat(r.creados.map(u => [u.legajo, u.nombre, r.clave, location.origin].map(csvCelda).join(';'))).join('\r\n'));
        });
        router(null, true);
      } catch (ex) { errorToast(ex); go.disabled = false; go.textContent = 'Importar'; }
    };
  });
}

/* ================= Puntos ================= */
async function vistaPuntos() {
  const { comisiones } = await GET('/api/docente/comisiones');
  if (!comisiones.length) return sinComisiones();
  const sel = comisionGuardada(comisiones);
  main.innerHTML = `
    <div class="page-head"><div><h1>Dar puntos</h1><p>Elegí estudiantes, la cantidad y el motivo. El motivo es obligatorio y lo ve cada estudiante en su historial.</p></div></div>
    <div class="grid-2">
      <section class="panel">
        <div class="mapa-head"><h2>Estudiantes</h2>${selectorComision(comisiones, sel, 'pt-com')}</div>
        <div class="btn-row" style="margin-top:12px"><input class="input" id="pt-buscar" placeholder="Buscar" style="margin:0;flex:1;min-width:160px"><button class="btn chico" id="pt-todos">Todos</button><button class="btn chico" id="pt-ninguno">Ninguno</button></div>
        <div class="selector-alumnos" id="pt-lista"></div>
      </section>
      <section class="panel">
        <h2>Asignar</h2>
        <form id="f-pts" class="stack" style="margin-top:12px">
          <label class="campo">Puntos<span class="ayuda">Usá un número negativo para descontar.</span><input class="input" name="amount" type="number" value="5" required></label>
          <div class="chips">${[1, 2, 5, 10, 20, -5].map(n => `<button type="button" class="chip" data-n="${n}">${signo(n)}</button>`).join('')}</div>
          <label class="campo">Motivo<span class="ayuda">Obligatorio. Ej.: "Resolvió en el pizarrón el ejercicio 3".</span><input class="input" name="reason" maxlength="140" required minlength="3"></label>
          <div class="chips" id="motivos">${['Participó en clase', 'Resolvió en el pizarrón', 'Ayudó a un compañero', 'Ganó el juego de la clase', 'Entregó a tiempo'].map(t => `<button type="button" class="chip" data-m="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <label class="campo">Categoría<select class="input" name="category">
            <option value="participacion">Participación en clase</option><option value="desafio">Desafío superado</option><option value="campo">Trabajo de campo</option><option value="bonus">Bonus</option><option value="ajuste">Ajuste</option></select></label>
          <button class="btn primario" id="pt-go">Dar puntos</button>
        </form>
      </section>
    </div>
    <section class="panel" style="margin-top:18px"><h2>Últimos movimientos</h2><div id="pt-mov"></div></section>`;
  let alumnos = [];
  const seleccion = new Set();
  const pintarLista = () => {
    const q = $('#pt-buscar').value.toLowerCase();
    $('#pt-lista').innerHTML = alumnos.filter(a => (a.legajo + ' ' + a.nombre).toLowerCase().includes(q)).map(a => `
      <label><input type="checkbox" value="${a.id}" ${seleccion.has(a.id) ? 'checked' : ''}>${avatarHTML(a.avatar, 26, 'estudiante', a.accesorio)}<span>${esc(a.nombre)} <span class="small muted">${esc(a.legajo)}</span></span><span class="pts">${a.puntos} pts</span></label>`).join('') || '<p class="vacio-estado">No hay estudiantes en esta comisión.</p>';
    $$('#pt-lista input').forEach(i => i.onchange = () => { i.checked ? seleccion.add(+i.value) : seleccion.delete(+i.value); actualizarBoton(); });
    actualizarBoton();
  };
  const actualizarBoton = () => { $('#pt-go').textContent = seleccion.size ? `Dar puntos a ${plural(seleccion.size, 'estudiante')}` : 'Elegí estudiantes'; $('#pt-go').disabled = !seleccion.size; };
  const cargar = async () => {
    const c = $('#pt-com').value;
    alumnos = (await GET(`/api/docente/comisiones/${c}/alumnos`)).alumnos.filter(a => a.activo);
    seleccion.clear(); pintarLista();
    const { movimientos, categorias } = await GET('/api/docente/puntos?comision=' + c);
    $('#pt-mov').innerHTML = movimientos.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Estudiante</th><th>Motivo</th><th>Dio</th><th class="num">Puntos</th><th></th></tr></thead><tbody>
      ${movimientos.map((m, i) => `<tr ${i >= 15 ? 'hidden data-extra' : ''}><td class="small">${fmtFecha(m.created_at)}</td><td>${esc(m.nombre)}</td><td class="small">${esc(m.reason)}<br><span class="muted">${esc(categorias[m.category] || m.category)}</span></td><td class="small">${esc(m.docente || '—')}</td><td class="num"><span class="monto ${m.amount >= 0 ? 'pos' : 'neg'}">${signo(m.amount)}</span></td>
      <td>${m.ref && m.ref.startsWith('actividad:') ? '' : `<button class="btn chico peligro" data-del="${m.id}">Anular</button>`}</td></tr>`).join('')}</tbody></table></div>${movimientos.length > 15 ? '<button class="btn chico" id="pt-mas" style="margin-top:12px">Mostrar más</button>' : ''}` : '<p class="muted">Todavía no hay movimientos en esta comisión.</p>';
    const mas = $('#pt-mas'); if (mas) mas.onclick = () => { $$('[data-extra]').forEach(tr => { tr.hidden = false; }); mas.remove(); };
    $$('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('¿Anular este movimiento? Se le restan esos puntos al estudiante.')) return; try { await DEL('/api/docente/puntos/' + b.dataset.del); toast('Movimiento anulado.'); cargar(); } catch (e) { errorToast(e); } });
  };
  $('#pt-com').onchange = () => { sessionStorage.setItem('com', $('#pt-com').value); cargar().catch(errorToast); };
  $('#pt-buscar').oninput = pintarLista;
  $('#pt-todos').onclick = () => { const q = $('#pt-buscar').value.toLowerCase(); alumnos.filter(a => (a.legajo + ' ' + a.nombre).toLowerCase().includes(q)).forEach(a => seleccion.add(a.id)); pintarLista(); };
  $('#pt-ninguno').onclick = () => { seleccion.clear(); pintarLista(); };
  $$('.chip[data-n]').forEach(ch => ch.onclick = () => { $('#f-pts').amount.value = ch.dataset.n; });
  $$('.chip[data-m]').forEach(ch => ch.onclick = () => { $('#f-pts').reason.value = ch.dataset.m; });
  $('#f-pts').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    if (f.reason.value.trim().length < 3) { toast('Escribí el motivo de los puntos.', 'error'); f.reason.focus(); return; }
    try {
      const r = await POST('/api/docente/puntos', { user_ids: [...seleccion], amount: +f.amount.value, category: f.category.value, reason: f.reason.value });
      toast(`Listo: ${signo(+f.amount.value)} a ${plural(r.cantidad, 'estudiante')}.`);
      f.reason.value = ''; await cargar();
    } catch (ex) { errorToast(ex); }
  };
  await cargar();
}

/* ================= Recorrido ================= */
async function vistaRecorrido() {
  const { comisiones } = await GET('/api/docente/comisiones');
  if (!comisiones.length) return sinComisiones();
  const sel = comisionGuardada(comisiones);
  main.innerHTML = `<div class="page-head"><div><h1>Recorrido</h1><p>Marcá cada unidad cuando la comisión la termina. Los estudiantes ven cómo avanza el grafo y, al completar un nivel, ganan su insignia.</p></div>${selectorComision(comisiones, sel, 'rc-com')}</div>
    <section class="panel" id="rc-grafo"></section><section class="panel" id="rc-lista" style="margin-top:18px"></section>`;
  const cargar = async () => {
    const c = $('#rc-com').value;
    const { unidades } = await GET('/api/docente/recorrido?comision=' + c);
    pintar(c, unidades);
  };
  const pintar = (c, unidades) => {
    $('#rc-grafo').innerHTML = `<div class="mapa-head"><h2>Así lo ven los estudiantes</h2><span class="small muted">${unidades.filter(u => u.terminada_at).length} de ${unidades.length} terminadas</span></div>${recorridoHTML(unidades)}`;
    $('#rc-lista').innerHTML = `<h2>Unidades</h2><ul class="unidades-lista">${unidades.map(u => `<li class="${u.terminada_at ? 'hecha' : ''}">
      <span class="u-icono">${icono(ICONO_UNIDAD[u.numero], 36)}</span>
      <span class="u-nombre"><b>Unidad ${u.numero} · ${esc(u.nombre)}</b><br><span class="small muted">Nivel ${romano(u.nivel)}${u.terminada_at ? ` · terminada el ${esc(fmtFechaLarga(u.terminada_at))}` : ''}</span></span>
      <input type="date" class="input" data-fecha="${u.id}" value="${u.terminada_at || hoyISO()}" aria-label="Fecha en que terminó la unidad ${u.numero}">
      <button class="btn ${u.terminada_at ? '' : 'primario'} chico" data-u="${u.id}" data-t="${u.terminada_at ? 0 : 1}">${u.terminada_at ? 'Desmarcar' : 'Marcar terminada'}</button></li>`).join('')}</ul>`;
    $$('[data-u]').forEach(b => b.onclick = async () => {
      try {
        const r = await POST('/api/docente/recorrido', { comision_id: +c, unidad_id: +b.dataset.u, terminada: b.dataset.t === '1', fecha: $(`[data-fecha="${b.dataset.u}"]`).value });
        toast(b.dataset.t === '1' ? 'Unidad marcada como terminada.' : 'Unidad desmarcada.'); pintar(c, r.unidades);
      } catch (e) { errorToast(e); }
    });
  };
  $('#rc-com').onchange = () => { sessionStorage.setItem('com', $('#rc-com').value); cargar().catch(errorToast); };
  await cargar();
}

/* ================= Retros (docente) ================= */
async function vistaRetrosDocente(id) {
  if (id && /^\d+$/.test(id)) return vistaRetroResultados(id);
  const tab = id === 'repositorio' || id === 'acciones' ? id : 'retros';
  main.innerHTML = `<div class="page-head"><div><h1>Retrospectivas</h1><p>Espacios de reflexión sobre la cursada. Participar suma ${'<span id="pr"></span>'} y los comentarios quedan en el repositorio para marcar accionables y registrar lo que se hizo.</p></div>
    <div class="tabs" role="tablist">${[['retros', 'Retros'], ['repositorio', 'Repositorio'], ['acciones', 'Acciones']].map(([k, t]) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${t}</button>`).join('')}</div></div>
    <div id="rt-body"></div>`;
  $$('.tabs button').forEach(b => b.onclick = () => { location.hash = '#/retros/' + (b.dataset.t === 'retros' ? '' : b.dataset.t); });
  const { ajustes } = await GET('/api/docente/ajustes');
  $('#pr').textContent = plural(+ajustes.puntos_retro, 'punto');
  if (tab === 'repositorio') return repositorioRetros();
  if (tab === 'acciones') return accionesRetros();
  const [{ retros, formatos }, { comisiones }] = await Promise.all([GET('/api/docente/retros'), GET('/api/docente/comisiones')]);
  $('#rt-body').innerHTML = `<div class="grid-2">
      <section class="panel"><h2>Retros</h2><div style="margin-top:12px">${retros.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Retro</th><th>Estado</th><th class="num">Participaron</th><th></th></tr></thead><tbody>
        ${retros.map(r => `<tr><td><b>${esc(r.titulo)}</b><br><span class="small muted">${esc(r.comision)} · ${esc(r.formatoNombre)} · ${fmtFecha(r.opens_at)}</span></td>
        <td><span class="etiqueta ${r.estado}">${{ abierta: 'Abierta', cerrada: 'Cerrada', proxima: 'Programada' }[r.estado]}</span>${r.estado === 'abierta' ? `<div class="reloj" style="font-size:1rem" data-cierra="${esc(r.closes_at)}"></div>` : ''}</td>
        <td class="num">${r.participantes}<br><span class="small muted">${plural(r.comentarios, 'comentario')}</span></td>
        <td style="white-space:nowrap;text-align:right"><a class="btn chico" href="#/retros/${r.id}">Ver</a>
          ${r.estado === 'abierta' ? `<button class="btn chico" data-acc="extender" data-id="${r.id}">+5 min</button><button class="btn chico peligro" data-acc="cerrar" data-id="${r.id}">Cerrar</button>` : `<button class="btn chico" data-acc="abrir" data-id="${r.id}">${r.estado === 'cerrada' ? 'Reabrir 10 min' : 'Abrir ya'}</button>`}</td></tr>`).join('')}</tbody></table></div>`
      : '<div class="vacio-estado"><h3>Todavía no hay retros</h3><p>Usá el formulario para abrir la primera.</p></div>'}</div></section>
      <section class="panel"><h2>Nueva retro</h2>
        <form id="f-retro" class="stack" style="margin-top:12px">
          <label class="campo">Título<input class="input" name="titulo" required maxlength="100" placeholder="Ej.: Cierre de la Unidad 1"></label>
          <label class="campo">Comisión<select class="input" name="comision"><option value="">Todas las comisiones</option>${comisiones.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></label>
          <label class="campo">Formato<select class="input" name="formato">${Object.entries(formatos).map(([k, f]) => `<option value="${k}">${esc(f.nombre)}</option>`).join('')}</select></label>
          <div class="metodo-box" id="metodo"></div>
          <div><span class="campo">Cuándo</span><div class="chips" id="r-cuando">${[['ya10', 'Ahora, 10 min'], ['ya15', 'Ahora, 15 min'], ['ya30', 'Ahora, 30 min'], ['prog', 'Programar']].map(([k, t], i) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${i === 1}">${t}</button>`).join('')}</div></div>
          <div class="form-grid" id="r-prog" hidden><label class="campo">Abre<input class="input" type="datetime-local" name="opens"></label><label class="campo">Cierra<input class="input" type="datetime-local" name="closes"></label></div>
          <label class="check"><input type="checkbox" name="anonima" checked> Anónima: no vas a ver quién escribió cada comentario.</label>
          <label class="check"><input type="checkbox" name="publicar"> Mostrar los comentarios a los estudiantes cuando cierre.</label>
          <button class="btn primario">Crear retro</button>
        </form></section></div>`;
  const metodo = () => { const f = formatos[$('#f-retro').formato.value]; $('#metodo').innerHTML = `<p class="small"><b>Columnas:</b> ${f.columnas.map(c => esc(c[1])).join(' · ')}</p><p class="small"><b>Cómo se hace:</b> ${esc(f.como)}</p><p class="small"><b>Para qué:</b> ${esc(f.para)}</p>`; };
  $('#f-retro').formato.onchange = metodo; metodo();
  let cuando = 'ya15';
  $$('#r-cuando .chip').forEach(ch => ch.onclick = () => { cuando = ch.dataset.k; $$('#r-cuando .chip').forEach(x => x.setAttribute('aria-pressed', x === ch)); $('#r-prog').hidden = cuando !== 'prog'; });
  $('#f-retro').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    const body = { titulo: f.titulo.value, comision_id: f.comision.value || null, formato: f.formato.value, anonima: f.anonima.checked, publicar: f.publicar.checked };
    if (cuando === 'prog') {
      if (!f.opens.value || !f.closes.value) return toast('Completá cuándo abre y cuándo cierra.', 'error');
      body.opens_at = new Date(f.opens.value).toISOString(); body.closes_at = new Date(f.closes.value).toISOString();
    } else body.minutos = +cuando.slice(2);
    try { await POST('/api/docente/retros', body); toast('Retro creada.'); router(); } catch (ex) { errorToast(ex); }
  };
  $$('[data-acc]').forEach(b => b.onclick = async () => {
    const acc = b.dataset.acc;
    if (acc === 'cerrar' && !confirm('¿Cerrar la retro ahora? Los estudiantes ya no van a poder responder.')) return;
    try { await PATCH('/api/docente/retros/' + b.dataset.id, { accion: acc, minutos: acc === 'extender' ? 5 : 10 }); router(); } catch (e) { errorToast(e); }
  });
  arrancarRelojes(() => setTimeout(router, 800));
}
async function vistaRetroResultados(id) {
  const { retro: r, resultados: res } = await GET('/api/docente/retros/' + id);
  main.innerHTML = `
    <div class="page-head"><div><a href="#/retros" class="small">Volver a las retros</a><h1 style="margin-top:6px">${esc(r.titulo)}</h1>
      <p>${esc(r.comision)} · ${esc(r.formatoNombre)} · ${r.anonima ? 'anónima' : 'con nombre'} · ${fmtFecha(r.opens_at)} a ${fmtFecha(r.closes_at)}</p></div>
      <div class="btn-row"><span class="etiqueta ${r.estado}">${{ abierta: 'Abierta', cerrada: 'Cerrada', proxima: 'Programada' }[r.estado]}</span>${r.estado === 'abierta' ? `<span class="reloj" data-cierra="${esc(r.closes_at)}"></span>` : ''}
      <button class="btn" id="exp">Descargar CSV</button><button class="btn peligro" id="del">Eliminar</button></div></div>
    <div class="grid-2" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
      <section class="panel"><h3>Participación</h3><div class="xp-num" style="font-size:3rem">${res.participantes}<small>de ${res.esperados}</small></div>
        <div class="barra"><i style="width:${res.esperados ? res.participantes / res.esperados * 100 : 0}%"></i></div></section>
      <section class="panel"><h3>Método</h3><p class="small" style="margin-top:8px">${esc(r.como)}</p><p class="small muted" style="margin-top:6px">${esc(r.para)}</p></section>
      <section class="panel"><h3>Visibilidad</h3><label class="check" style="margin-top:10px"><input type="checkbox" id="pub" ${r.publicar ? 'checked' : ''}> Los estudiantes ven los comentarios cuando la retro cierra.</label></section>
    </div>
    <section class="panel" style="margin-top:18px"><div class="mapa-head"><h2>Comentarios</h2><span class="small muted">Marcá con ★ los accionables o creá una acción desde el comentario</span></div>
      <div class="columnas">${r.columnas.map(([k, t]) => { const its = res.items.filter(i => i.columna === k); return `<div class="columna"><h3>${esc(t)}<span class="muted">${its.length}</span></h3>
        ${its.map(i => notaDocente(i)).join('') || '<p class="small muted">Sin comentarios todavía.</p>'}</div>`; }).join('')}</div></section>`;
  conectarNotas(main);
  $('#pub').onchange = async e => { try { await PATCH('/api/docente/retros/' + id, { publicar: e.target.checked }); toast(e.target.checked ? 'Los estudiantes verán los comentarios al cerrar.' : 'Comentarios ocultos para los estudiantes.'); } catch (ex) { errorToast(ex); } };
  $('#exp').onclick = () => {
    const nom = Object.fromEntries(r.columnas);
    descargar(`retro-${id}.csv`, ['columna;comentario;accionable;autor;fecha'].concat(res.items.map(i => [nom[i.columna] || i.columna, i.texto, i.accionable ? 'sí' : '', i.autor || '', fmtFecha(i.created_at)].map(csvCelda).join(';'))).join('\r\n'));
  };
  $('#del').onclick = async () => {
    if (!confirm('¿Eliminar esta retro con todos sus comentarios? También se descuentan los puntos de participación. No se puede deshacer.')) return;
    try { await DEL('/api/docente/retros/' + id); toast('Retro eliminada.'); location.hash = '#/retros'; } catch (e) { errorToast(e); }
  };
  arrancarRelojes(() => setTimeout(router, 800));
  if (r.estado === 'abierta') timers.push(setInterval(() => { if (!document.hidden && !$('#modal').open) router(); }, 20000));
}
const notaDocente = i => `<div class="nota${i.accionable ? ' accionable' : ''}" data-item="${i.id}">${esc(i.texto)}${i.autor ? `<span class="autor">${esc(i.autor)}</span>` : ''}
  <span class="nota-acciones"><button class="estrella-btn" data-star="${i.id}" aria-pressed="${!!i.accionable}" title="${i.accionable ? 'Quitar de accionables' : 'Marcar como accionable'}">${i.accionable ? '★' : '☆'}</button><button class="link-btn" data-accion-de="${i.id}">Crear acción</button></span></div>`;
function conectarNotas(root, recargar) {
  $$('[data-star]', root).forEach(b => b.onclick = async () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    try { await PATCH('/api/docente/retro-items/' + b.dataset.star, { accionable: on }); b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆'; b.closest('.nota, .repo-item').classList.toggle('accionable', on); } catch (e) { errorToast(e); }
  });
  $$('[data-accion-de]', root).forEach(b => b.onclick = () => {
    const texto = b.closest('[data-item]').firstChild.textContent.trim();
    modalAccion({ item_id: +b.dataset.accionDe, origen: texto }, recargar);
  });
}
function modalAccion(base, despues) {
  abrirModal(`<h2>${base.id ? 'Editar acción' : 'Nueva acción'}</h2>${base.origen ? `<p class="muted">A partir de: “${esc(base.origen)}”</p>` : ''}
    <form id="f-acc" class="stack"><label class="campo">Qué se va a hacer (o se hizo)<textarea class="input" name="texto" maxlength="300" required placeholder="Ej.: Sumamos una clase de consulta antes del parcial">${esc(base.texto || '')}</textarea></label>
    <label class="campo">Estado<select class="input" name="estado">${Object.entries(ESTADO_ACCION).map(([k, t]) => `<option value="${k}" ${base.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="ayuda">Los estudiantes ven las acciones en marcha y hechas.</span></label>
    <div class="btn-row"><button class="btn primario">Guardar</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button></div></form>`, b => {
    $('#f-acc', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      try {
        if (base.id) await PATCH('/api/docente/acciones/' + base.id, { texto: f.texto.value, estado: f.estado.value });
        else await POST('/api/docente/acciones', { texto: f.texto.value, estado: f.estado.value, item_id: base.item_id || null });
        cerrarModal(); toast('Acción guardada.'); despues ? despues() : router();
      } catch (ex) { errorToast(ex); }
    };
  });
}
async function repositorioRetros() {
  const { comisiones } = await GET('/api/docente/comisiones');
  const box = $('#rt-body');
  box.innerHTML = `<section class="panel"><div class="mapa-head"><h2>Todo lo que se dijo en las retros</h2>
      <div class="btn-row">${selectorComision(comisiones, sessionStorage.getItem('repo-com') || '', 'repo-com', true)}<label class="check"><input type="checkbox" id="solo-acc"> Solo accionables</label><input class="input" id="repo-q" placeholder="Buscar" style="margin:0;width:180px"><button class="btn chico" id="repo-csv">CSV</button></div></div>
    <div id="repo-lista" style="margin-top:14px"></div></section>`;
  let items = [];
  const pintar = () => {
    const q = $('#repo-q').value.toLowerCase();
    const vis = items.filter(i => i.texto.toLowerCase().includes(q));
    const porRetro = [...new Set(vis.map(i => i.retro_id))];
    $('#repo-lista').innerHTML = vis.length ? porRetro.map(rid => { const its = vis.filter(i => i.retro_id === rid); const r = its[0];
      return `<div class="repo-grupo"><h3>${esc(r.titulo)} <span class="small muted">· ${esc(r.comision)} · ${fmtFecha(r.opens_at)}</span></h3>
        ${its.map(i => `<div class="repo-item${i.accionable ? ' accionable' : ''}" data-item="${i.id}"><span class="repo-texto">${esc(i.texto)}</span><span class="small muted">${esc(i.columnaNombre)}${i.acciones ? ` · ${plural(i.acciones, 'acción', 'acciones')}` : ''}</span>
          <span class="nota-acciones"><button class="estrella-btn" data-star="${i.id}" aria-pressed="${i.accionable}">${i.accionable ? '★' : '☆'}</button><button class="link-btn" data-accion-de="${i.id}">Crear acción</button></span></div>`).join('')}</div>`; }).join('')
      : '<p class="muted">No hay comentarios para mostrar.</p>';
    conectarNotas(box, cargar);
  };
  const cargar = async () => {
    const c = $('#repo-com').value;
    items = (await GET(`/api/docente/repositorio?${c ? 'comision=' + c + '&' : ''}${$('#solo-acc').checked ? 'accionables=1' : ''}`)).items;
    pintar();
  };
  $('#repo-com').onchange = () => { sessionStorage.setItem('repo-com', $('#repo-com').value); cargar().catch(errorToast); };
  $('#solo-acc').onchange = () => cargar().catch(errorToast);
  $('#repo-q').oninput = pintar;
  $('#repo-csv').onclick = () => descargar('repositorio-retros.csv', ['retro;comision;fecha;columna;comentario;accionable'].concat(items.map(i => [i.titulo, i.comision, fmtFecha(i.opens_at), i.columnaNombre, i.texto, i.accionable ? 'sí' : ''].map(csvCelda).join(';'))).join('\r\n'));
  await cargar();
}
async function accionesRetros() {
  const { acciones } = await GET('/api/docente/acciones');
  const box = $('#rt-body');
  const columnas = [['pendiente', 'Pendientes'], ['en_marcha', 'En marcha'], ['hecha', 'Hechas']];
  box.innerHTML = `<section class="panel"><div class="mapa-head"><h2>Acciones a partir de las retros</h2><button class="btn primario" id="nueva-acc">Nueva acción</button></div>
    <p class="small muted" style="margin-top:6px">Los estudiantes ven las acciones en marcha y hechas en su sección de retros, con el comentario que las originó.</p>
    <div class="columnas">${columnas.map(([k, t]) => { const its = acciones.filter(a => a.estado === k); return `<div class="columna"><h3>${t}<span class="muted">${its.length}</span></h3>
      ${its.map(a => `<div class="nota accion-nota"><b>${esc(a.texto)}</b>${a.origen ? `<span class="autor">“${esc(a.origen)}”${a.retro ? ` · ${esc(a.retro)}` : ''}</span>` : ''}<span class="autor">${esc(a.comision || 'Todas las comisiones')}</span>
        <span class="nota-acciones">${columnas.filter(c => c[0] !== k).map(c => `<button class="link-btn" data-mover="${a.id}" data-estado="${c[0]}">→ ${c[1]}</button>`).join('')}<button class="link-btn" data-editar="${a.id}">Editar</button><button class="link-btn peligro" data-borrar="${a.id}">Borrar</button></span></div>`).join('') || '<p class="small muted">Nada por acá.</p>'}</div>`; }).join('')}</div></section>`;
  $('#nueva-acc').onclick = () => modalAccion({}, () => accionesRetros());
  $$('[data-mover]', box).forEach(b => b.onclick = async () => { try { await PATCH('/api/docente/acciones/' + b.dataset.mover, { estado: b.dataset.estado }); accionesRetros(); } catch (e) { errorToast(e); } });
  $$('[data-editar]', box).forEach(b => b.onclick = () => { const a = acciones.find(x => String(x.id) === b.dataset.editar); modalAccion({ ...a, origen: a.origen }, () => accionesRetros()); });
  $$('[data-borrar]', box).forEach(b => b.onclick = async () => { if (!confirm('¿Borrar esta acción?')) return; try { await DEL('/api/docente/acciones/' + b.dataset.borrar); accionesRetros(); } catch (e) { errorToast(e); } });
}

/* ================= Actividades de gamificación ================= */
const IDEAS_ACTIVIDADES = [
  { titulo: 'Batalla de tablas de verdad', tipo: 'juego', descripcion: 'Equipos de 4. Se proyecta una proposición; gana el primer equipo que levanta la tabla correcta en papel. 5 rondas.' },
  { titulo: 'Escape room lógico', tipo: 'juego', descripcion: 'Tres candados: el código de cada uno sale de simplificar un circuito, de un diagrama de Venn y de un conteo. El primer equipo en abrir los tres gana.' },
  { titulo: 'Venn humano', tipo: 'juego', descripcion: 'Aros o cintas en el piso como conjuntos A, B y C. Cada estudiante se ubica según sus respuestas (trabaja, programa, juega) y la clase escribe la operación de cada zona.' },
  { titulo: 'Grafo de la comisión', tipo: 'juego', descripcion: 'Con un ovillo de lana, cada estudiante pasa el hilo a quien conoce. Después se analizan grados, componentes conexas y caminos sobre el grafo armado.' },
  { titulo: 'Dijkstra en el campus', tipo: 'campo', descripcion: 'Por equipos, miden tiempos entre puntos de la facultad y calculan el camino mínimo. Gana el equipo cuya predicción se acerca más al tiempo real.' },
  { titulo: 'Torneo de compuertas', tipo: 'juego', descripcion: 'Llaves eliminatorias por parejas: se muestra un circuito digital y gana quien dice primero la salida para unas entradas dadas.' },
  { titulo: 'Dominó inductivo', tipo: 'repaso', descripcion: 'Fichas con pasos de demostraciones por inducción mezclados; cada equipo arma la demostración en orden (caso base, hipótesis, paso inductivo).' },
  { titulo: 'Jefe de nivel', tipo: 'repaso', descripcion: 'Repaso antes de cada parcial: 10 preguntas por equipos con puntos para la Copa de comisiones.' },
];
async function vistaActividades() {
  const [{ actividades, tipos, hoy }, { comisiones }] = await Promise.all([GET('/api/docente/actividades'), GET('/api/docente/comisiones')]);
  main.innerHTML = `<div class="page-head"><div><h1>Actividades</h1><p>Registrá las actividades de gamificación que se hicieron o se van a hacer. Si les asignás una insignia, la reciben quienes estuvieron.</p></div><button class="btn primario" id="nueva-act">Nueva actividad</button></div>
    <div class="grid-2">
      <section class="panel"><h2>Registro</h2>${actividades.length ? `<ul class="actividades">${actividades.map(a => `<li>
        <span class="act-icono">${icono(a.insignia_icono || 'estrella', 40)}</span>
        <div class="act-info"><b>${esc(a.titulo)}</b> <span class="etiqueta ${a.estado === 'realizada' ? 'ok' : 'proxima'}">${a.estado === 'realizada' ? 'Realizada' : 'Planificada'}</span>
          <br><span class="small muted">${esc(fmtFechaLarga(a.fecha))} · ${esc(tipos[a.tipo] || a.tipo)} · ${esc(a.comision || 'Todas las comisiones')}${a.autor ? ' · ' + esc(a.autor) : ''}</span>
          ${a.descripcion ? `<p class="small" style="margin-top:4px">${esc(a.descripcion)}</p>` : ''}
          <span class="small muted">${a.insignia_nombre ? `Insignia: <b>${esc(a.insignia_nombre)}</b> · ` : ''}${a.puntos ? `${a.puntos} puntos por asistir · ` : ''}${plural(a.asistentes, 'asistente')}</span></div>
        <div class="act-botones"><button class="btn chico primario" data-asist="${a.id}">Asistentes</button><button class="btn chico" data-edit="${a.id}">Editar</button></div></li>`).join('')}</ul>`
        : '<div class="vacio-estado"><h3>Todavía no hay actividades</h3><p>Creá una o tomá una idea de la lista.</p></div>'}</section>
      <section class="panel"><h2>Ideas para la clase</h2><p class="small muted" style="margin-top:6px">Juegos y dinámicas para hacer en el aula. Tocá una para planificarla.</p>
        <ul class="ideas">${IDEAS_ACTIVIDADES.map((i, k) => `<li><button class="idea" data-idea="${k}"><b>${esc(i.titulo)}</b><span class="small muted">${esc(i.descripcion)}</span></button></li>`).join('')}</ul></section>
    </div>`;
  $('#nueva-act').onclick = () => modalActividad({ fecha: hoy }, comisiones, tipos);
  $$('[data-idea]').forEach(b => b.onclick = () => { const i = IDEAS_ACTIVIDADES[+b.dataset.idea]; modalActividad({ ...i, fecha: hoy, insignia_nombre: i.titulo, insignia_icono: 'estrella' }, comisiones, tipos); });
  $$('[data-edit]').forEach(b => b.onclick = () => modalActividad(actividades.find(a => String(a.id) === b.dataset.edit), comisiones, tipos));
  $$('[data-asist]').forEach(b => b.onclick = () => modalAsistentes(+b.dataset.asist));
}
function modalActividad(a, comisiones, tipos) {
  let iconoSel = a.insignia_icono || 'estrella';
  abrirModal(`<h2>${a.id ? 'Editar actividad' : 'Nueva actividad'}</h2>
    <form id="f-act" class="form-grid">
      <label class="campo full">Título<input class="input" name="titulo" required maxlength="100" value="${esc(a.titulo || '')}"></label>
      <label class="campo">Tipo<select class="input" name="tipo">${Object.entries(tipos).map(([k, t]) => `<option value="${k}" ${a.tipo === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="campo">Fecha<input class="input" type="date" name="fecha" required value="${esc(a.fecha || '')}"></label>
      <label class="campo">Comisión<select class="input" name="comision"><option value="">Todas</option>${comisiones.map(c => `<option value="${c.id}" ${a.comision_id === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
      <label class="campo">Estado<select class="input" name="estado"><option value="planificada" ${a.estado !== 'realizada' ? 'selected' : ''}>Planificada</option><option value="realizada" ${a.estado === 'realizada' ? 'selected' : ''}>Realizada</option></select></label>
      <label class="campo full">Descripción<textarea class="input" name="descripcion" maxlength="600">${esc(a.descripcion || '')}</textarea></label>
      <label class="campo">Puntos por asistir<span class="ayuda">0 si no suma puntos.</span><input class="input" type="number" name="puntos" min="0" max="500" value="${a.puntos || 0}"></label>
      <label class="campo">Insignia para los que estuvieron<span class="ayuda">Dejalo vacío si no hay insignia.</span><input class="input" name="insignia" maxlength="40" value="${esc(a.insignia_nombre || '')}" placeholder="Ej.: Batalla de tablas"></label>
      <div class="full"><span class="campo">Dibujo de la insignia</span><div class="iconos-elegir">${ICONOS_ACTIVIDAD.map(n => `<button type="button" class="icono-btn" data-ico="${n}" aria-pressed="${n === iconoSel}" aria-label="${n}">${icono(n, 34)}</button>`).join('')}</div></div>
      <div class="btn-row full"><button class="btn primario">Guardar</button><button type="button" class="btn" onclick="cerrarModal()">Cancelar</button>${a.id ? '<button type="button" class="btn peligro" id="borrar-act" style="margin-left:auto">Eliminar</button>' : ''}</div></form>`, b => {
    $$('.icono-btn', b).forEach(x => x.onclick = () => { iconoSel = x.dataset.ico; $$('.icono-btn', b).forEach(y => y.setAttribute('aria-pressed', y === x)); });
    $('#f-act', b).onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      const body = { titulo: f.titulo.value, tipo: f.tipo.value, fecha: f.fecha.value, comision_id: f.comision.value || null, estado: f.estado.value, descripcion: f.descripcion.value, puntos: +f.puntos.value, insignia_nombre: f.insignia.value, insignia_icono: iconoSel };
      try { if (a.id) await PATCH('/api/docente/actividades/' + a.id, body); else await POST('/api/docente/actividades', body); cerrarModal(); toast('Actividad guardada.'); router(); } catch (ex) { errorToast(ex); }
    };
    const br = $('#borrar-act', b);
    if (br) br.onclick = async () => { if (!confirm('¿Eliminar la actividad? Se quitan también su insignia y sus puntos a quienes los tenían.')) return; try { await DEL('/api/docente/actividades/' + a.id); cerrarModal(); toast('Actividad eliminada.'); router(); } catch (ex) { errorToast(ex); } };
  });
}
async function modalAsistentes(id) {
  const { actividad: a, alumnos } = await GET('/api/docente/actividades/' + id);
  const sel = new Set(alumnos.filter(x => x.asistio).map(x => x.id));
  const marcaron = alumnos.filter(x => x.marco_clase).length;
  abrirModal(`<h2>¿Quiénes estuvieron en “${esc(a.titulo)}”?</h2>
    <p class="muted">${esc(fmtFechaLarga(a.fecha))} · ${esc(a.comision || 'Todas las comisiones')}. ${a.insignia_nombre ? `Reciben la insignia <b>${esc(a.insignia_nombre)}</b>` : 'Sin insignia'}${a.puntos ? ` y ${plural(a.puntos, 'punto')}` : ''}.</p>
    <div class="btn-row"><button class="btn chico" id="as-marcaron" ${marcaron ? '' : 'disabled'}>Marcar los ${marcaron} que dijeron que fueron a clase ese día</button><button class="btn chico" id="as-todos">Todos</button><button class="btn chico" id="as-ninguno">Ninguno</button></div>
    <div class="selector-alumnos" id="as-lista">${alumnos.map(x => `<label><input type="checkbox" value="${x.id}" ${sel.has(x.id) ? 'checked' : ''}><span>${esc(x.nombre)} <span class="small muted">${esc(x.legajo)}${a.comision_id ? '' : ' · ' + esc(x.comision || '')}</span></span>${x.marco_clase ? '<span class="etiqueta ok">dijo que fue</span>' : ''}</label>`).join('') || '<p class="vacio-estado">No hay estudiantes.</p>'}</div>
    <div class="btn-row"><button class="btn primario" id="as-guardar">Guardar asistentes</button><button class="btn" onclick="cerrarModal()">Cancelar</button></div>`, b => {
    const sync = () => $$('#as-lista input', b).forEach(i => { i.checked = sel.has(+i.value); });
    $$('#as-lista input', b).forEach(i => i.onchange = () => { i.checked ? sel.add(+i.value) : sel.delete(+i.value); });
    $('#as-marcaron', b).onclick = () => { alumnos.filter(x => x.marco_clase).forEach(x => sel.add(x.id)); sync(); };
    $('#as-todos', b).onclick = () => { alumnos.forEach(x => sel.add(x.id)); sync(); };
    $('#as-ninguno', b).onclick = () => { sel.clear(); sync(); };
    $('#as-guardar', b).onclick = async () => { try { const r = await PUT(`/api/docente/actividades/${id}/asistentes`, { user_ids: [...sel] }); cerrarModal(); toast(`Listo: ${plural(r.asistentes, 'asistente')}.`); router(); } catch (e) { errorToast(e); } };
  });
}

/* ================= Ajustes ================= */
async function vistaAjustes() {
  const [{ ajustes }, { docentes }] = await Promise.all([GET('/api/docente/ajustes'), GET('/api/docente/docentes')]);
  main.innerHTML = `
    <div class="page-head"><div><h1>Ajustes</h1><p>Contraseña inicial, valores de puntos y docentes de la cátedra.</p></div>
      <a class="btn" href="/api/docente/respaldo" download title="Un archivo con todos los datos del sitio: usuarios, puntos, retros, ánimo, perfiles">Descargar respaldo</a></div>
    <div class="grid-2">
      <section class="panel"><h2>Contraseña inicial común</h2>
        <form id="f-clave-ini" class="stack" style="margin-top:12px"><label class="campo">Contraseña inicial<span class="ayuda">La usan los estudiantes importados, los usuarios nuevos y los blanqueos. Todos deben cambiarla al entrar.</span><input class="input" name="clave_inicial" value="${esc(ajustes.clave_inicial)}" minlength="6" required autocomplete="off"></label>
        <button class="btn primario">Guardar contraseña inicial</button></form>
        <h2 style="margin-top:28px">Puntos</h2>
        <form id="f-aj" class="form-grid" style="margin-top:14px">
          <label class="campo">Por respuesta correcta en juegos<input class="input" type="number" min="0" name="puntos_por_acierto" value="${esc(ajustes.puntos_por_acierto)}"></label>
          <label class="campo">Tope diario de juegos<span class="ayuda">Máximo por día entre todos los juegos.</span><input class="input" type="number" min="0" name="tope_diario_juegos" value="${esc(ajustes.tope_diario_juegos)}"></label>
          <label class="campo">Por participar en una retro<input class="input" type="number" min="0" name="puntos_retro" value="${esc(ajustes.puntos_retro)}"></label>
          <label class="campo">Meta mensual de juegos<span class="ayuda">Puntos de juegos para la insignia del mes.</span><input class="input" type="number" min="0" name="meta_mensual_juegos" value="${esc(ajustes.meta_mensual_juegos)}"></label>
          <label class="campo">Tope por reclamo<span class="ayuda">Máximo de puntos que un estudiante puede pedir por aporte. 0 desactiva los reclamos.</span><input class="input" type="number" min="0" name="tope_reclamo" value="${esc(ajustes.tope_reclamo)}"></label>
          <label class="campo">Reclamos pendientes por estudiante<span class="ayuda">Cuántos puede tener esperando a la vez.</span><input class="input" type="number" min="1" name="reclamos_pendientes_max" value="${esc(ajustes.reclamos_pendientes_max)}"></label>
          <div class="full"><button class="btn primario">Guardar valores</button></div>
        </form></section>
      <section class="panel"><h2>Docentes</h2>
        <ul class="lista-mov" style="margin-top:10px">${docentes.map(d => `<li><span class="con-avatar">${avatarHTML(d.avatar, 34, 'profe')}<span><b>${esc(d.nombre)}</b><br><span class="small muted">${esc(d.legajo)} · ${d.must_change ? 'sin primer ingreso' : d.last_login ? 'último ingreso ' + fmtFecha(d.last_login) : ''}</span></span></span>
          ${d.yo ? '<span class="etiqueta ok">vos</span>' : `<button class="btn chico" data-blanq="${d.id}" data-n="${esc(d.nombre)}">Blanquear</button>`}</li>`).join('')}</ul>
        <form id="f-doc" class="form-grid" style="margin-top:14px"><label class="campo">Usuario<input class="input" name="legajo" required placeholder="Ej.: jperez"></label>
          <label class="campo">Nombre<input class="input" name="nombre" required></label><div class="full"><button class="btn">Agregar docente</button></div></form></section>
    </div>`;
  $('#f-clave-ini').onsubmit = async e => { e.preventDefault(); try { await PUT('/api/docente/ajustes', { clave_inicial: e.target.clave_inicial.value }); toast('Contraseña inicial guardada.'); } catch (ex) { errorToast(ex); } };
  $('#f-aj').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try { await PUT('/api/docente/ajustes', Object.fromEntries(['puntos_por_acierto', 'tope_diario_juegos', 'puntos_retro', 'meta_mensual_juegos', 'tope_reclamo', 'reclamos_pendientes_max'].map(k => [k, f[k].value]))); toast('Valores guardados.'); } catch (ex) { errorToast(ex); }
  };
  $$('[data-blanq]').forEach(b => b.onclick = async () => {
    if (!confirm(`¿Blanquear la contraseña de ${b.dataset.n}? Va a entrar con la contraseña inicial común y tendrá que cambiarla.`)) return;
    try { const r = await POST(`/api/docente/usuarios/${b.dataset.blanq}/blanquear`); toast(`Listo: ${r.nombre} entra con la contraseña inicial.`); router(); } catch (e) { errorToast(e); }
  });
  $('#f-doc').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try { const r = await POST('/api/docente/docentes', { legajo: f.legajo.value, nombre: f.nombre.value }); abrirModal(`<h2>Docente agregado</h2><p>${esc(r.nombre)} entra con el usuario <b>${esc(r.legajo)}</b> y la contraseña inicial <b class="credenciales">${esc(r.clave)}</b>.</p><div class="btn-row"><button class="btn primario" onclick="cerrarModal()">Listo</button></div>`); router(null, true); }
    catch (ex) { errorToast(ex); }
  };
}
