# Generador Banner Lista 3 V5

Versión simplificada del generador de banners. El objetivo de esta versión es que el usuario pueda usar el sistema con menos botones y menos pasos.

## Cambios principales V5

- Se eliminó el botón **Generar banner**.
- El banner se actualiza automáticamente al subir foto, mover la foto, cambiar zoom, escribir nombre, cambiar categoría o cambiar plantilla.
- Se eliminó el botón **Mejorar foto con IA demo**.
- Se eliminó el botón **Compartir**.
- Se dejó solo el botón **Descargar PNG**.
- El campo **Nombre** ahora es obligatorio para descargar el banner.
- El sistema valida antes de descargar:
  1. Foto cargada.
  2. Nombre completo ingresado.
  3. Autorización de uso de imagen marcada.
- La foto se procesa localmente en el navegador para la vista previa; esta versión ya no sube la foto al servidor.

## Instalación

```bash
npm install
cp .env.example .env
npm start
```

Abrir en el navegador:

```bash
http://localhost:3000
```

## Uso

1. Subir una foto.
2. Ajustar con flechas y zoom.
3. Escribir el nombre obligatorio.
4. Elegir categoría.
5. Elegir fondo / posición de foto.
6. Marcar la autorización de uso de imagen.
7. Descargar PNG.

## Estructura

```text
generador-banner-lista3-v5/
├── public/
│   ├── assets/backgrounds/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── server.js
├── package.json
├── .env.example
└── README.md
```

## Dónde ajustar posiciones de foto

Archivo:

```text
public/app.js
```

Objeto:

```js
const BACKGROUNDS = { ... }
```

Puedes ajustar `x`, `y`, `w`, `h` y `r` para mover o redimensionar la foto dentro de cada plantilla.
