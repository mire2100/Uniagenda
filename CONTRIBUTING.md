# Cómo colaborar con UniAgenda 💙

## 1. Reportar un error o proponer una idea (sin programar)
1. Entra al repositorio en GitHub → pestaña **Issues** → **New issue**.
2. Elige la plantilla y llénala. Si puedes, agrega una captura de pantalla.

## 2. Hacer un cambio en el código (pull request)

### Opción fácil: desde la web de GitHub
1. Abre el archivo que quieres cambiar y toca el **lápiz ✏️** (“Edit this file”).
2. GitHub creará automáticamente tu copia (*fork*).
3. Haz el cambio, baja y toca **Commit changes** → **Propose changes** → **Create pull request**.
4. Describe qué cambiaste y por qué. ¡Listo! La persona dueña lo revisará.

### Opción con tu computadora
1. Haz un *fork* (botón **Fork** arriba a la derecha) y clónalo.
2. Abre una terminal en la carpeta y ejecuta un servidor local:
   ```
   python3 -m http.server 8000
   ```
   Luego abre `http://localhost:8000` en tu navegador.
3. Crea una rama (`git checkout -b mi-mejora`), haz tus cambios, súbelos y abre el pull request.

## Reglas sencillas
- **Todo en español** (textos de la app, comentarios y mensajes).
- **Sin frameworks ni dependencias**: HTML, CSS y JavaScript puro, para que cualquiera pueda editarlo.
- Si cambias archivos de la app, **sube el número de `VERSION` en `sw.js`** para que los teléfonos reciban la versión nueva.
- Si agregas un archivo `.js` nuevo, añádelo también a la lista `FILES` de `sw.js`.
- Nunca agregues pagos con dinero real ni recolección de datos personales.
- Prueba tu cambio en modo claro y oscuro, y en tamaño de celular.

## Ideas por si quieres empezar
- Más especies o accesorios para la mascota.
- Estadísticas de estudio por materia.
- Widgets o atajos.
- Traducción a otros idiomas.
