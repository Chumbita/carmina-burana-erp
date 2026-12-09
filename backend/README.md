# Backend Carmina Burana ERP

## Estructura de carpetas
```bash
backend/
├── src/
│   ├── presentation/             # Puerta de entrada al backend.   
│   │   ├── api/                  # Estructura de la API.
│   │   │   ├── routers/          # Endpoints organizados por módulo funcional.
│   │   ├── schemas/              # Modelos Pydantic que definen la estructura de requests y responses.
│   │   ├── dependencies/         # Funciones de inyección de dependencias de FastAPI.
│   │   └── middleware/           # Middlewares personalizados.
│   ├── application/              # Lógica de negocio.
│   │   ├── use_cases/            # Todos los caso de uso del sistema organizado por módulo.
│   │   │   └── use_case_x/
│   │   └── interfaces/           # Interfaces (Servicios que la aplicación necesita pero que serán implementados en infraestructura.).
│   │       └── services.py
│   ├── domain/                   # Núcleo de la lógica de negocio.
│   │   ├── entities/             # Entidades del dominio.
│   │   ├── value_objects/        # Objetos inmutables que se definen por sus valores y contienen validaciones.
│   │   ├── repositories/         # Interfaces de los repositorios.
│   │   └── services/             # Interfaces de servicios de dominio que coordinan lógica que no pertenece naturalmente a una sola entidad.

│   ├── infrastructure/           # Implementaciones técnicas y detalles de bajo nivel.
│   │   ├── database/             
│   │   │   ├── models/           # Modelos de SQLAlchemy que representan las tablas de la base de datos.
│   │   │   ├── repositories/     # Implementaciones concretas de los repositorios definidos en el dominio.
│   │   │   ├── session.py
│   │   │   └── base.py
│   │   ├── services/             # Implementaciones concretas de servicios externos.
│   │   ├── security/             # Utilidades de seguirdad.
│   │   └── config/               # Configuración centralizada del sistema. 

│   ├── shared/                   # Contiene código utilitario que se usa transversalmente en todas las capas. Solo debe haber aquí funciones verdaderamente genéricas que no pertenecen a ninguna capa específica.
│   │   ├── __init__.py
│   │   ├── utils.py
│   │   └── constants.py
│   └── main.py
├── run.py                        # Archivo de ejecución principal. 
├── .env                          # Variable de entorno.
├── .env.example                  # Plantilla de variables de entorno.
├── requirements.txt              # Requerimientos del sistema. 
```

## Instalar dependencias
1. Activá el entorno virtual.
2. Ejecutá `pip install -r requirements.txt`

## Actualizar dependencias
En caso de que instales nuevas independencias, para actualizar el archvio `requirements.txt`, debes ejecutar `pip freeze > requirements.txt`

## Lanzar programa
Ejecutá `python run.py`

## Alembic y migraciones
Una vez que hayas creado tus modelos en `src/infrastructure/database/models`, hay que importarlos en Alembic en el archivo `alembic/env.py` --> `from src.infrastructure.database.models import tu_modelo` 

Ahora deben serguir los siguientes pasos para generar la migración. En la consola:
1. Generar la migración  
`alembic revision --autogenerate -m "comentario_de_migración"`  
Esto te va a generar automáticamente un archivo en `alembic/versions`.  

2. Tenés que verificar que el archivo generado se haya generado correctamente con las especificacioes en tu modelo. En caso de haber inconsistencia debes corregirlas.  

3. Aplicar la migración  
`alembic upgrade head`  

4. Verificar que la o las tablas se hayan generado en la base de datos.

## Recetas de cerveza (API backend)

Las recetas son snapshots versionados independientes de BOM. Cada versión se almacena como un registro distinto asociado a `beer.item_id`; editar crea una sucesora y no modifica versiones anteriores.

- `POST /recipes`: crea una primera receta o una sucesora. El cuerpo incluye `beer_id`, `reference_quantity`, `expected_quantity`, `volume_uom_id`, `ingredients` y, opcionalmente, `measurements`.
- `GET /recipes/paginated?page=1&page_size=20&q=<nombre>&status=active|inactive|all`: listado resumido, filtrado y paginado en base de datos; `status` predetermina `active`, `page_size` se limita a 20, e `inactive`/`all` incluyen versiones descontinuadas. Requiere `Authorization: Bearer <token>`.
- `GET /recipes/options`: opciones de cervezas, UOM de volumen e insumos de producción con categoría y unidad para filtrar los grupos de ingredientes del formulario; no incluye insumos de envasado. Con `available_for_new_recipe=true`, excluye cervezas que ya tienen una receta activa; con `include_inactive_ingredients=true`, también devuelve categorías de insumos inactivos para mostrar recetas históricas. Requiere bearer token.
- `GET /recipes/beers/{beer_id}/versions`: consulta el historial de versiones de una cerveza; requiere bearer token.
- `GET /recipes/{recipe_id}`: obtiene el snapshot completo de una versión; requiere bearer token.
- `PUT /recipes/{recipe_id}`: crea una versión sucesora; el ID indicado debe corresponder a la versión activa.
- `DELETE /recipes/{recipe_id}`: realiza borrado lógico únicamente si la versión no está referenciada por órdenes de producción; en caso contrario responde `409 Conflict`.

Las cantidades de referencia y rendimiento esperado se expresan en la UOM de volumen indicada por `volume_uom_id`. El ítem de cerveza debe tener también una UOM base de tipo volumen para poder planificar lotes mediante receta. Cada línea de ingrediente incluye su propia `uom_id`. Las órdenes se planifican mediante `POST /production-orders/plan` con exactamente uno de `bom_id` o `recipe_version_id`; el ID de receta almacenado fija la versión utilizada aunque luego se publique una sucesora.