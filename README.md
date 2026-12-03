# 📚 UniAgenda (versión web)

Planificador universitario **gratis** para estudiantes de medicina. Funciona en el navegador
y se puede **instalar en el celular** como si fuera una app (iPhone y Android), incluso **sin internet**.

👉 **Abrir la app:** `https://TU-USUARIO.github.io/uniagenda/` *(cambia TU-USUARIO por el usuario de GitHub de quien publica)*

## ✨ Qué hace

| Sección | Funciones |
|---|---|
| **Hoy** | Saludo con tu nombre, cuenta regresiva a la próxima semana de exámenes, clases y pendientes del día |
| **Pendientes** | Línea de tiempo por día, vistas de semana y mes con “+” en cada día, tipos editables (emoji y color), recordatorios |
| **Horario** | Cuadrícula semanal compacta (emoji o nombre), selector de día, temas de clase por fecha |
| **Notas** | Materias de 1, 2 o 3 partes con sus porcentajes, actividades y examen, profesor/aula/horario por parte |
| **Exámenes** | Semanas de parciales/finales con color, lugar del examen; al marcarlo hecho pide la nota y la lleva a Notas |
| **Estudiar** | Cronómetro: Pomodoro, 52/17, Ultradiano, Bloques, Sprint y Personalizado. Monedas 🪙 y diamantes 💎 |
| **Mascota** | Tipo Tamagotchi: 14 especies, nace estudiando, evoluciona por semana, tienda, ropa y decoración |

Tus datos se guardan **solo en tu teléfono**. Desde *Ajustes → Tus datos* puedes **exportar e importar una copia** (archivo JSON).

## 📲 Instalar en el celular

- **iPhone (Safari):** abre el link → botón **Compartir** (cuadrado con flecha) → **“Agregar a inicio”**.
- **Android (Chrome):** abre el link → menú **⋮** → **“Instalar app”** o “Agregar a pantalla principal”.

> ⚠️ En iPhone, Safari y la app instalada guardan los datos **por separado**. Usa la app desde el ícono
> de inicio. Si quieres pasar datos de uno a otro, exporta una copia y luego impórtala.

## 🤝 ¿Quieres ayudar a mejorarla?

¡Gracias! No necesitas saber programar para ayudar:

- **Ideas o errores:** ve a la pestaña **Issues** → **New issue** → elige “Reportar un error” o “Proponer una idea”.
- **Cambios en el código:** lee [CONTRIBUTING.md](CONTRIBUTING.md) — explica paso a paso cómo hacer un *pull request*.

## 🗂️ Cómo está organizado el código

No usa frameworks ni instalaciones: es HTML, CSS y JavaScript puro. Basta con abrir los archivos y editar.

```
index.html              Página principal y barra de pestañas
manifest.webmanifest    Datos para instalar como app (nombre, íconos)
sw.js                   Service worker: funciona sin internet
css/styles.css          Todo el diseño (modo claro/oscuro, color de acento)
js/app.js               Arranque y navegación
js/store.js             Datos guardados en el dispositivo
js/grades.js            Cálculo de notas (partes y porcentajes)
js/rewards.js           Monedas, diamantes y recompensas por notas
js/timer.js             Cronómetro de estudio
js/pet/                 Mascota: especies (dibujos SVG), tienda y reglas
js/views/               Una pantalla por archivo (hoy, pendientes, horario…)
```

## 🧮 Reglas de notas

- 1 parte = General 100 % · 2 partes = Teoría 80 % / Tutoría 20 % · 3 partes = Teoría 45 % / Tutoría 20 % / Práctica 35 %.
- Cada parte = Actividades 60 % (promedio) + Examen 40 %.
- Escala por defecto 0–100, aprobado con 70 (se cambia en Ajustes).

## 📄 Licencia

[MIT](LICENSE): cualquiera puede usar, copiar y mejorar este proyecto.
