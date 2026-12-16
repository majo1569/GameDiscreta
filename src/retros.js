// Formatos de retrospectiva: columnas, cómo se hace y para qué sirve cada uno.
const FORMATOS = {
  rapida: {
    nombre: 'Rápida',
    columnas: [['funciono', 'Lo que funcionó'], ['mejorar', 'Lo que mejoraría'], ['idea', 'Una idea']],
    como: 'Cada estudiante escribe al menos una nota por columna en 5 a 10 minutos. Al final se leen en voz alta las que más se repiten.',
    para: 'Tomar el pulso de la clase en poco tiempo, por ejemplo al terminar un tema.',
  },
  ssc: {
    nombre: 'Empezar · Dejar · Seguir',
    columnas: [['empezar', 'Empezar a hacer'], ['dejar', 'Dejar de hacer'], ['seguir', 'Seguir haciendo']],
    como: 'Se piensa en la cursada (de la cátedra y de cada uno): qué conviene empezar, qué dejar y qué mantener. Después se eligen 1 o 2 propuestas para probar.',
    para: 'Llegar a cambios concretos y fáciles de probar en las próximas clases.',
  },
  '4l': {
    nombre: '4L',
    columnas: [['gusto', 'Me gustó'], ['aprendi', 'Aprendí'], ['falto', 'Me faltó'], ['deseo', 'Desearía']],
    como: 'Se completan las cuatro columnas pensando en la unidad que terminó. "Me faltó" y "Desearía" son las que más ideas dan para mejorar.',
    para: 'Cerrar una unidad mirando lo que se aprendió y también cómo se sintió.',
  },
  starfish: {
    nombre: 'Estrella de mar (Starfish)',
    columnas: [['empezar', 'Empezar a hacer'], ['dejar', 'Dejar de hacer'], ['seguir', 'Seguir haciendo'], ['mas', 'Hacer más'], ['menos', 'Hacer menos']],
    como: 'Como Empezar · Dejar · Seguir, pero con dos brazos más: lo que está bien y conviene hacer más, y lo que no hay que dejar pero sí hacer menos.',
    para: 'Ajustar con matices: no todo se agrega o se saca, a veces solo hace falta más o menos de algo.',
  },
  velero: {
    nombre: 'El velero',
    columnas: [['viento', 'Viento: lo que nos impulsa'], ['ancla', 'Ancla: lo que nos frena'], ['rocas', 'Rocas: riesgos que vemos venir'], ['isla', 'Isla: a dónde queremos llegar']],
    como: 'Se imagina la cursada como un velero que va hacia una isla (por ejemplo, aprobar el nivel). Cada nota va a la parte del dibujo que le corresponde.',
    para: 'Mirar hacia adelante: detectar a tiempo lo que puede complicar un parcial o un trabajo.',
  },
  examen: {
    nombre: 'Reflexión del examen',
    columnas: [['bien', 'Qué hice bien'], ['falto', 'Qué me faltó'], ['cambio', 'Qué voy a hacer distinto'], ['pedido', 'Qué le pido a los profes']],
    como: 'Se completa después de recibir la nota de un parcial o un nivel. Cada estudiante piensa en cómo estudió y cómo resolvió, no solo en el resultado.',
    para: 'Aprender del examen más allá de la nota y decirle a la cátedra qué ayuda necesitan.',
  },
};

module.exports = { FORMATOS };
