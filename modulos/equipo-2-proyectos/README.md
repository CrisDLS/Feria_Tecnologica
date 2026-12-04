# FeriaTech — parte Python

Este paquete contiene únicamente el backend: Flask para atender las solicitudes y SQLite para guardar la información. No incluye ni modifica el HTML.

## Ejecución en Windows

1. Instala Python 3.10 o posterior.
2. Abre PowerShell en esta carpeta.
3. Crea y activa un entorno virtual:
   ```powershell
   py -m venv .venv
   .venv\Scripts\Activate.ps1
   ```
4. Instala Flask:
   ```powershell
   py -m pip install -r requirements.txt
   ```
5. Ejecuta el servidor:
   ```powershell
   py app.py
   ```

El backend crea `feriatech.db` y carga seis proyectos ficticios cuando inicia por primera vez. La interfaz que ya tienen debe colocarse en `templates/index.html` para que la ruta `/` pueda mostrarla; alternativamente, el backend se puede presentar y probar por sus rutas `/api`.

## Rutas principales

- `GET /api/projects?q=&status=` — consultar, buscar y filtrar.
- `POST /api/projects` — registrar un proyecto y generar su ID `FT-2026-NNN`.
- `GET /api/projects/<id>` y `PUT /api/projects/<id>` — consultar y editar.
- `PUT /api/projects/<id>/participants` — asociar participantes.
- `POST /api/projects/<id>/deactivate` — dar de baja cambiando el estado a `Baja`.
- `GET /api/categories`, `POST /api/categories`, `DELETE /api/categories/<id>` — administrar categorías.
- `GET /api/reports` — obtener estadísticas.
- `POST /api/demo/reset` — restaurar los datos de demostración.

## Cómo explicar el código

`app.py` define las rutas HTTP. Recibe parámetros o datos JSON, llama a la operación correspondiente y devuelve una respuesta JSON. `database.py` crea las tablas, inserta los datos iniciales, valida campos y hace las consultas y cambios en SQLite.

Las tablas `projects` y `categories` relacionan cada proyecto con una categoría. La tabla `participants` guarda el catálogo de estudiantes y `project_participants` relaciona estudiantes con proyectos; esa tabla intermedia representa una relación muchos-a-muchos. La baja se registra como estado `Baja`, así se conserva el historial y el proyecto sigue apareciendo en consultas y reportes.
