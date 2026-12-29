# Deep Work

Aplicación de productividad: Pomodoro vinculado a tareas, proyectos con subproyectos,
notas, objetivos y estadísticas de tiempo enfocado. Todo en un mismo lugar.

![Deep Work](./assets/live.png)

**[Ver en vivo](https://deep-work-theta.vercel.app)**

---

## Qué es

Deep Work nació de un problema propio. Uso Focus To Do para el Pomodoro y usaba Notion
para organizar proyectos y notas, y siempre terminaba con la información partida entre dos
aplicaciones: el temporizador en una, las tareas en otra, las notas de esas tareas en un
tercer lado.

Quería una sola herramienta: Pomodoro, tareas, proyectos con subproyectos, notas y
estadísticas de todo eso junto. Como no la encontraba, la construí.

Fue además el proyecto de la cursada de JavaScript en CoderHouse, pero el alcance lo
definí yo.

**Mi rol:** diseño e implementación.

---

## Qué hace

- **Dashboard** con próximas tareas ordenadas por vencimiento, progreso de objetivos y
  horas de foco acumuladas
- **Tareas** con fecha de vencimiento, asignación a proyectos y edición en línea
- **Proyectos** con subproyectos y tareas anidadas
- **Notas**
- **Objetivos** con checklist y porcentaje de avance calculado
- **Pomodoro** vinculado a una tarea concreta: el tiempo enfocado se acumula en esa tarea.
  Se maneja con un reloj de arena dibujado en `canvas`: se da vuelta para arrancar o pausar,
  la arena cae durante la sesión y la sección pasa a modo foco
- **Estadísticas**: tiempo total, tareas completadas, ranking de tareas por tiempo, tiempo
  por proyecto y un gráfico de evolución por día o por semana

---

## Decisiones

**Es una SPA sin framework.** La navegación no recarga la página: `loadPage()` trae el
fragmento HTML de la sección con `fetch` y lo inyecta en el contenedor principal. Cada
sección tiene su propio inicializador, que corre recién cuando esa vista se monta. Es el
comportamiento de un router, escrito a mano.

**Si un fragmento no carga, la vista no queda vacía.** Cada sección tiene un contenido de
respaldo. Una pantalla en blanco no le dice nada al usuario; un título y un mensaje, sí.

**El Pomodoro no cuenta tiempo en abstracto: lo cuenta contra una tarea.** Al terminar o
pausar una sesión, los segundos se suman al `focusTimeSeconds` de la tarea elegida y se
propagan al proyecto y subproyecto donde esa tarea vive. De ahí salen después las
estadísticas: no son un contador aparte, son el mismo dato mirado de otra forma.

**El temporizador se calcula por diferencia de tiempo real, no contando ticks.** En cada
intervalo mide cuántos segundos pasaron de verdad (`Date.now()`), en lugar de asumir que
pasó uno. Si el navegador ralentiza el intervalo en una pestaña en segundo plano —cosa que
hace— el conteo sigue siendo correcto.

**Descansos automáticos, con descanso largo cada cuatro sesiones**, siguiendo la técnica
Pomodoro clásica. El trabajo arranca a pedido; el descanso arranca solo.

**El gráfico de estadísticas está dibujado a mano sobre `canvas`.** Ejes, grilla,
etiquetas, línea, puntos y el degradé del área: todo con la API de canvas, contemplando el
`devicePixelRatio` para que no se vea borroso en pantallas de alta densidad. Podría haber
sumado una librería de gráficos, pero quería entender qué hace por dentro.

**Los estilos están en SASS con arquitectura de parciales:** `utilities/` con variables y
mixins, `layout/` con un archivo por sección y `themes/` para el modo claro. Con ocho
secciones, una hoja única habría sido imposible de mantener.

**Lo que más me costó fue llevarlo a la realidad.** Tenía muy claro qué quería —lo venía
pensando desde mi propia forma de organizarme— y traducir esa idea completa a algo que
funcione de verdad, con todas las partes conectadas entre sí, fue el verdadero desafío.

---

## Los datos

Todo se guarda en `localStorage`, así que la aplicación funciona sin backend y la
información sobrevive al cierre del navegador:

| Clave | Qué guarda |
|---|---|
| `tareas-list` | Tareas, con fecha, estado y tiempo enfocado |
| `projects-list` | Proyectos, subproyectos y sus tareas |
| `notas-list` | Notas |
| `objetivos-list` | Objetivos y sus checklists |
| `pomodoro-sessions` | Registro de sesiones con marca de tiempo |

Las tareas se mantienen sincronizadas entre la lista global y los proyectos: completar una
tarea desde el proyecto la marca también en la lista general, y viceversa.

---

## Stack

JavaScript · SASS · HTML · Canvas API · SweetAlert2

---

## Estructura

```
├── index.html
├── main.js
├── pages/          fragmentos HTML de cada sección
├── sass/
│   ├── utilities/  variables y mixins
│   ├── layout/     estilos por sección
│   ├── themes/     modo claro
│   └── style.scss
├── css/            compilado
├── js/
│   └── hourglass.js  el reloj de arena del Pomodoro
└── assets/
```

---

## Cómo correrlo

```bash
git clone https://github.com/iTzTomitox/Deep-Work.git
cd Deep-Work
```

Abrí `index.html` con Live Server —hace falta un servidor, porque las secciones se cargan
con `fetch`— o entrá a la [versión publicada](https://deep-work-theta.vercel.app).

Para modificar los estilos:

```bash
sass sass/style.scss css/style.css --watch
```

---

## Créditos

El reloj de arena del Pomodoro está basado en la plantilla
[Sandturn](https://uberdesigner.ai/t/sandturn) de uberdesigner, adaptada a JavaScript sin
framework y a los colores y la tipografía de Deep Work.

---

**Tomas Beron** — [Portfolio](https://portfolio-tomas-beron.vercel.app) · [LinkedIn](https://linkedin.com/in/tomas-beron) · [Behance](https://behance.net/tomasberon)