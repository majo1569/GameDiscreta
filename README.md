# Game Discreta

Sitio de gamificación para la cátedra de **Lógica y Estructuras Discretas** (UTN FRRe, Ingeniería en Sistemas de Información). Los docentes cargan puntos con motivo, siguen a sus alumnos, marcan el avance de cada comisión por las unidades y abren retrospectivas. Los estudiantes ven sus puntos, su lugar en el podio, el recorrido de su comisión, sus insignias, su avatar, juegan y registran cómo se sienten.

## Usuarios y contraseñas

- **Docentes:** al arrancar por primera vez se crean `yanina`, `ana`, `carolina`, `placido`, `mirtha` y `majo`. Todas entran con la **contraseña inicial común** y la cambian en el primer ingreso. Desde Ajustes se pueden agregar más docentes.
- **Estudiantes:** se crean importando el CSV de inscriptos de cada comisión. Entran con su **legajo** y la misma contraseña inicial común, y la cambian la primera vez.
- **Contraseña inicial común:** por defecto `discreta2027`. Se cambia en Ajustes o con la variable `CLAVE_INICIAL` antes del primer arranque. Como este repositorio es público, **conviene cambiarla antes de cargar usuarios**.
- **Blanquear o asignar:** en Alumnos → Contraseña, un docente puede blanquear (vuelve a la contraseña inicial y pide cambiarla) o asignar una contraseña puntual. También puede blanquear a otro docente desde Ajustes.
- Las contraseñas se guardan con bcrypt; la nueva no puede ser el usuario ni la contraseña inicial. Tras 6 intentos fallidos se bloquea el ingreso 10 minutos.

## Qué puede hacer cada uno

### Docentes
| Sección | Qué hace |
|---|---|
| Panel | Por comisión: estudiantes que ya ingresaron, unidades terminadas, ánimo del día, preguntas de juegos del mes y podio. Retros abiertas, próximas actividades y acciones pendientes. |
| Alumnos | Comisiones, importación del listado (.xlsx del sistema o CSV) con vista previa, alta individual, ficha de cada estudiante (puntos, historial con motivo y docente, insignias, ánimo de 6 semanas, clases, juegos, retros), contraseña y edición. Gráfico de ánimo y asistencia de la comisión en las últimas 2 semanas. |
| Puntos | Dar o descontar puntos a varios estudiantes a la vez. **El motivo es obligatorio** y lo ve el estudiante. Hay motivos rápidos y categorías (participación, desafío, trabajo de campo, bonus, ajuste). |
| Reclamos | Los puntos de clase que piden los estudiantes. Se aprueban con un clic, de a uno o todos los seleccionados, y se puede cambiar la cantidad antes de aprobar. Se filtran por comisión o por "los que me nombran", y avisa si ese día ya tenía puntos cargados. El menú muestra cuántos esperan. |
| Recorrido | Marcar cada unidad del programa como terminada (con fecha) por comisión. Los estudiantes ven un **grafo dirigido** U1 → U7 que avanza. Al completar las unidades de un nivel, toda la comisión gana la insignia del nivel. |
| Retros | Crear retros abiertas por un rato (10, 15 o 30 minutos, o programadas). **Repositorio** de todo lo dicho, con accionables (★) y **acciones** (pendiente, en marcha, hecha) que los estudiantes ven. |
| Actividades | Registro de actividades de gamificación hechas o planificadas (juego en clase, repaso, desafío). Pueden dar puntos y una **insignia a quienes estuvieron**; al cargar asistentes se puede marcar de un toque a quienes dijeron "Hoy fui a clase" ese día. Incluye ideas de juegos para el aula. |
| Conocé la comisión | El tablero de cada comisión, el mismo resumen anónimo que ven los estudiantes. Tocando a un estudiante se abre su ficha, con su perfil completo e insignias. |
| Ranking | Podio por comisión, ranking general, Copa de comisiones y exportación a CSV. |
| Ajustes | Contraseña inicial, puntos por acierto, tope diario de juegos, puntos por retro, meta mensual de juegos y docentes. |

### Estudiantes
- **Ánimo del día** (franja destacada del inicio): cómo se sintieron hoy (5 caras) y si fueron a clase, con un tracker de las últimas 4 semanas.
- **Puntos y rango**: 9 rangos con nombres de la materia. Al subir de rango se desbloquean **accesorios para el avatar**.
- **Reclamar puntos de clase**: si un profe les dio puntos y no los ven, los piden con qué hicieron, el día y el docente (hasta 10 puntos por aporte y 3 reclamos esperando a la vez, configurable). Ven si está pendiente, aprobado o no aprobado.
- **Completá tu perfil**: preguntas opcionales (edad, ciudad, con quién viven, si trabajan, si recursan, por qué eligieron la carrera, qué esperan de la materia, tiempo libre, deportes, equipo, géneros de películas, la última serie, un artista, el último libro, una recomendación). Al primer ingreso los lleva al perfil para armar el avatar y responder.
- **Perfiles de la comisión**: ven el avatar, el rango, las insignias y las respuestas que cada compañero eligió mostrar.
- **Conocé la comisión**: tablero anónimo con edades, ciudades, convivencia, trabajo, lenguajes, frases sobre la carrera, nube del tiempo libre, deportes, hinchadas, géneros, cartelera de series, biblioteca de la comisión, música y recomendaciones.
- **Tu lugar**: el podio de la comisión o, si no están en él, su posición con el de arriba y el de abajo.
- **Recorrido**: el grafo dirigido de unidades de su comisión.
- **Juegos**: 15 juegos por unidad, 3 de ellos interactivos. Meta mensual de puntos de juegos y top del mes de la comisión.
- **Retros**: completar las que estén abiertas (suman 1 punto por participar) y ver "Lo que cambiamos a partir de las retros".
- **Perfil**: avatar con el kit de AED Studio, accesorios, apodo para el ranking y cambio de contraseña.

## Puntos

| Fuente | Valor por defecto | Dónde se cambia |
|---|---|---|
| Docente (participación, desafío, bonus…) | El que elija, con motivo | — |
| Juegos | 1 por respuesta correcta, hasta 10 por día | Ajustes |
| Retrospectiva | 1 por participar (una vez por retro) | Ajustes |
| Actividad en clase | Los que defina la actividad, a quienes estuvieron | Actividades |
| Reclamo aprobado | Los que apruebe el docente (categoría participación) | Tope por reclamo en Ajustes |

## Insignias

- **Recorrido:** Nivel I, II y III (la comisión terminó las unidades del nivel).
- **En clase:** Primera mano levantada (primer punto por participar), Lo dije en clase (primer reclamo aprobado), Presente (5 clases marcadas), Bitácora (ánimo registrado 7 días).
- **Comunidad:** Perfil completo (12 preguntas respondidas).
- **Ranking:** Llegué al podio y Primer lugar (quedan aunque después baje).
- **Retros:** Primer aporte y Circuito de retros (3 retros).
- **Juegos:** Medio centenar (50 preguntas), Doscientas, Tres días seguidos, Semana completa, Lámpara encendida, Pintor de Venn, Ruta más corta, Fila verdadera, Camino de 5, Camino hamiltoniano, Grafo completo (5 días distintos), Recorrido euleriano (todos los juegos).
- **Metas del mes:** "Práctica de [mes]" por cada mes en que suma la meta de puntos de juegos (30 por defecto). Se ve el progreso.
- **Estuve ahí:** las insignias que cada docente crea para una actividad.

## Rangos y accesorios

| Rango | Desde | Accesorio que desbloquea |
|---|---|---|
| Proposición simple | 0 | — |
| Conectivo | 100 | Pin de conectivo |
| Tautología | 250 | Banderín V |
| Diagrama de Venn | 450 | Globos de Venn |
| Anillo | 700 | Marco de Cayley |
| Grafo conexo | 1.000 | Órbita de grafo |
| Árbol maximal | 1.350 | Laureles de árbol |
| Camino mínimo | 1.750 | Ruta de Dijkstra |
| Paso inductivo | 2.200 | Aura inductiva |

## Juegos

| Unidad | Juego | Tipo |
|---|---|---|
| 1 Lógica | Encendé la lámpara | Interactivo: abrir y cerrar llaves de un circuito |
| 1 Lógica | Tautología o no · V o F · Circuito de llaves | Preguntas |
| 2 Conjuntos | Pintá el Venn | Interactivo: pintar las zonas de una operación |
| 2 Conjuntos | Zona sombreada · Cardinales | Preguntas |
| 3 Estructuras | Tabla de operación · Compuertas | Preguntas |
| 4 Grafos | Camino mínimo | Interactivo: armar la ruta más corta (Dijkstra) |
| 4 Grafos | Leé el grafo · Recorridos | Preguntas |
| 5 Combinatoria | Contá bien | Preguntas |
| 6 Inducción | Paso inductivo | Preguntas |
| 7 Recurrencia | El que sigue | Preguntas |

Las preguntas se generan al azar y se corrigen en el servidor. Los docentes pueden jugar para probar, sin sumar puntos.

## Retrospectivas

No están atadas a la nota: son un espacio de reflexión. Suman 1 punto por participar (configurable) y son anónimas por defecto. Cada formato explica cómo se hace y para qué sirve:

| Formato | Columnas | Para qué |
|---|---|---|
| Rápida | Lo que funcionó · Lo que mejoraría · Una idea | Tomar el pulso en poco tiempo |
| Empezar · Dejar · Seguir | Empezar · Dejar · Seguir | Cambios concretos y fáciles de probar |
| 4L | Me gustó · Aprendí · Me faltó · Desearía | Cerrar una unidad |
| Estrella de mar (Starfish) | Empezar · Dejar · Seguir · Hacer más · Hacer menos | Ajustar con matices |
| El velero | Viento · Ancla · Rocas · Isla | Anticipar riesgos antes de un parcial |
| Reflexión del examen | Qué hice bien · Qué me faltó · Qué voy a hacer distinto · Qué le pido a los profes | Aprender de un parcial más allá de la nota |

## Privacidad del perfil

- Todas las preguntas son opcionales.
- **Cada estudiante elige qué respuestas mostrar**: cada pregunta tiene "Visible en mi perfil" (por defecto, ninguna). Su comisión ve en su perfil el avatar, el rango, las insignias y solo esas respuestas. Hay un botón "Ver cómo me ven".
- **Los docentes ven el perfil completo** de cada estudiante en su ficha (respuestas e insignias), con la marca de cuáles son visibles.
- Los gráficos de "Conocé la comisión" son anónimos: suman las respuestas de todos, sin nombres. El tablero se abre con al menos 5 perfiles completos, y edad, ciudad, con quién viven, si trabajan y si recursan necesitan además 5 respuestas en esa pregunta; las ciudades con una sola persona se suman en "Otras ciudades".
- Solo se pueden ver perfiles de la propia comisión.

## Listado de inscriptos (.xlsx o CSV)

Se puede subir **el listado tal como lo descarga el sistema de la facultad (.xlsx)**: el sitio busca el encabezado aunque haya títulos arriba ("Alumnos cursando…", "Comisión…"), toma solo las columnas **Legajo** y **Alumno** e ignora las notas. También sirve un CSV de Excel o Google Sheets, con coma o punto y coma:

```
legajo;apellido;nombre
27801;Gómez;Lucía
```

Encabezados que reconoce: legajo (o "N° Legajo"), alumno, nombre, "apellido y nombre", o apellido y nombre en columnas separadas. Sin encabezado, la primera columna es el legajo y la segunda el nombre.

- Antes de importar muestra una **vista previa**: cuántos son nuevos, cuántos ya están y cuántos se mueven desde otra comisión, y qué filas tienen errores.
- Los nombres escritos en mayúsculas se prolijan (`ACOSTA,  Sandra Liliana` → `Acosta, Sandra Liliana`).
- Si un legajo ya existe, se actualiza su nombre y su comisión sin tocar su contraseña ni sus puntos.
- Los archivos .xls viejos hay que guardarlos antes como .xlsx o .csv.

Hay un ejemplo en `ejemplos/inscriptos-ejemplo.csv`.

## Ponerlo en marcha

Requiere **Node.js 22.9 o posterior**. Los datos se guardan en una base SQLite: en tu computadora es un archivo dentro de `DATA_DIR` (por defecto, la carpeta `data`); publicado en internet, es una base gratuita de **Turso** (SQLite en la nube). La clave que firma las sesiones se genera sola la primera vez y queda guardada en la base.

### En tu computadora

```bash
npm install
npm start                 # http://localhost:3000
```

Entrá con un usuario docente (por ejemplo `majo`) y la contraseña inicial `discreta2027`; te va a pedir una propia. **Antes de importar estudiantes, cambiá la contraseña inicial común en Ajustes**, porque este repositorio es público.

### Publicarlo en internet gratis: Vercel + Turso

Vercel publica el sitio y Turso guarda los datos (puntos, retros, perfiles, reclamos) durante todo el cuatrimestre. Los dos tienen plan gratuito sin tarjeta y no se "duermen". Se hace una sola vez:

**1. La base de datos en Turso**

1. Entrá a [turso.tech](https://turso.tech) → **Sign up** con tu cuenta de GitHub.
2. **Create database** → nombre `game-discreta`. Si te deja elegir región, elegí **AWS US East (Virginia)**, que es donde Vercel corre el sitio.
3. En la página de la base, copiá la **URL** (empieza con `libsql://`).
4. En la misma página, generá un token (**Create token**; sin vencimiento y con lectura y escritura) y copialo. Guardalo como una contraseña: con él se puede leer y cambiar la base.

**2. El sitio en Vercel**

1. Entrá a [vercel.com](https://vercel.com) con tu cuenta de GitHub → **Add New → Project** → elegí el repositorio `GameDiscreta` → **Import**.
2. Antes de publicar, abrí **Environment Variables** y cargá estas dos:
   - `TURSO_DATABASE_URL` = la URL de Turso
   - `TURSO_AUTH_TOKEN` = el token
3. **Deploy**. Al terminar, Vercel te da la dirección pública (algo como `game-discreta.vercel.app`): ese es el enlace para el campus.

La primera visita crea las tablas y los usuarios docentes. No hay que configurar nada más. Si te olvidaste las variables, el sitio lo avisa con un mensaje; cargalas en **Settings → Environment Variables** y volvé a publicar (**Deployments → ⋯ → Redeploy**).

**Atajo:** en Vercel también podés ir a **Storage → Create Database → Turso**: crea la base y carga las dos variables solo. Elegí el plan gratuito.

Cada vez que se sube un cambio al repositorio, Vercel vuelve a publicar solo; los datos quedan en Turso y no se tocan.

**Cuánto alcanza el plan gratis.** Turso Free da 5 GB y millones de lecturas por mes; con 6 comisiones de 100 estudiantes la base ocupa unos pocos MB. Vercel Hobby es para uso no comercial, como una materia.

### Otras opciones

- **Docker** en un servidor propio o de la facultad (guarda la base en un archivo):

```bash
docker build -t game-discreta .
docker run -d --name game-discreta -p 3000:3000 -v game-discreta-datos:/data game-discreta
```

- Cualquier hosting de Node con las dos variables de Turso funciona igual que Vercel.

### Respaldos

En **Ajustes → Descargar respaldo** cualquier docente baja un archivo `.sql` con todo (usuarios, puntos, reclamos, retros, ánimo, perfiles). Conviene bajarlo cada semana y guardarlo en Drive. Se abre con [DB Browser for SQLite](https://sqlitebrowser.org) (**Archivo → Importar → Base de datos desde archivo SQL**) y con él se puede rearmar la base en Turso o en un archivo local.

### Datos de ejemplo

```bash
DATA_DIR=./demo-data npm run demo
DATA_DIR=./demo-data npm start
```

Crea 3 comisiones con 12 estudiantes (legajos desde 27801, contraseña `demo1234`), ánimo de 4 semanas, puntos, perfiles y reclamos. No lo corras sobre la base real.

## Estructura

```
src/server.js        API y servidor (Express)
src/db.js            Conexión (archivo local o Turso), esquema SQLite, unidades y ajustes
src/gamification.js  Rangos, insignias, ranking, recorrido y metas del mes
src/games.js         Generadores y validación de los juegos
src/retros.js        Formatos de retrospectiva (columnas, cómo y para qué)
src/accesorios.js    Accesorios del avatar por rango
src/perfil.js        Preguntas del perfil y resumen de "Conocé la comisión"
src/csv.js           Lectura de listados de inscriptos (CSV o filas de un .xlsx)
src/xlsx.js          Lector mínimo de planillas .xlsx, sin dependencias
public/              Sitio (HTML, CSS y JavaScript sin dependencias)
public/js/           Vistas comunes, de estudiantes, de docentes y de comunidad (reclamos y perfil)
public/visuales.js   Dibujos: insignias, accesorios, Venn, llaves, compuertas, grafos y árboles
public/vendor/       Kit de avatares de AED Studio
scripts/demo.js      Datos de ejemplo
```

Los avatares usan `aed-avatar.global.js` del kit de AED Studio. El servidor valida cada avatar con el rol de la sesión (un estudiante no puede guardarse un avatar de profe) y cada accesorio con el rango del estudiante.
