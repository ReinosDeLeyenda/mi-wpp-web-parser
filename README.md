# WPP Sniff Explorer

Visor e indexador web local de alta velocidad para paquetes de **World of Warcraft** decodificados con **WowPacketParser (WPP)**.

## Caracteristicas Principales

- **Indexacion Ligera Deduplicada (SQLite):** Almacena unicamente el resumen por archivo (`Opcode`, `ID Hex`, conteo de apariciones y entidades clave como `SpellID`, `Entry`, `QuestID`, `ItemID`, `MapID`), reduciendo en mas de un 95% el espacio en disco frente a los volcados completos.
- **Decodificacion Bajo Demanda y Enlaces a Wowhead:** Al abrir un sniff especifico para inspeccionar sus paquetes, extrae y decodifica el archivo al vuelo convirtiendo cada ID en un enlace clicable directo a **Wowhead**, con opcion de descarga directa del archivo.
- **Procesamiento Multi-Proceso y Control de RAM:** Ejecucion paralela configurable desde la interfaz web (**Hilos** y **RAM Max en GB**, `8` por defecto) aprovechando multiples nucleos de CPU sin bloqueo GIL, con cancelacion segura, reanudacion inteligente y memoria persistente de builds no soportadas.
- **Soporte Multi-Formato y Comprimidos Anidados:** Navega subdirectorios mostrando el progreso `parseados/totales` y procesa archivos `.pkt`, `.bin`, `.txt` (ya parseados por WPP), bases de datos `.sqlite`/`.db` (con conversion automatica a `.pkt` v3.1 comprimido) y archivos comprimidos `.zip`, `.7z`, `.rar` o `.gz` incluso anidados.
- **Constructor Dinamico de Busquedas Booleanas:** Filtra en tiempo real por tipo de entidad (`Spell`, `Unit`, `GameObject`, `Item`, `Quest`, `Gossip`, `Map`, `Area`, etc.), nombre de opcode (con autocompletado) o ID hexadecimal (`0x...`) encadenando condiciones con **`AND`**, **`OR`** y **`AND NOT`**.
- **Estadisticas Globales y Exportacion de Opcodes No Parseados:** Desglosa paquetes correctos, con errores, ignorados (*skipped*) y sin estructura, permitiendo exportar en `.txt` la lista completa de opcodes no parseados.
- **Detector de Duplicados y Privacidad Local:** Identifica sniffs duplicados comparando contenido y entidades, y protege tus rutas locales exclusivamente en `config.json` (excluido en `.gitignore`).

## Recomendacion de Rendimiento (SSD o RAMDisk para Temporales)

Durante el indexado masivo en paralelo, `WowPacketParser.exe` descomprime paquetes binarios y genera volcados temporales de texto de gran tamano (cientos de megabytes o varios gigabytes por archivo) antes de extraer el indice ligero.

- **Usa un SSD NVMe rapido** como **Carpeta destino temporales** en la configuracion (evita apuntar los temporales a un disco duro mecanico HDD, especialmente si es el mismo disco donde lees los sniffs).
- **Optimo (RAMDisk):** Si dispones de 32 GB o 64 GB de RAM, crea una unidad virtual en memoria (por ejemplo `R:\` mediante **AIM Toolkit** en Windows, en formato NTFS con asignacion dinamica de memoria) y configurala como **Carpeta destino temporales**. Esto elimina por completo el cuello de botella de escritura en disco y multiplica la velocidad de decodificacion multi-nucleo.

## Estructura del Proyecto

```text
wpp-sniff-explorer/
├── app.py                  # Punto de entrada FastAPI y configuracion
├── database.py             # Conexion SQLite (WAL), locks y config.json
├── parser_engine.py        # Orquestador multi-proceso y carga bajo demanda
├── wow_versions.json       # Definicion de expansiones, parches y builds
├── config.example.json     # Plantilla de configuracion
├── index.html              # Interfaz web principal
├── start.bat               # Lanzador automatico para Windows
├── parsers/
│   ├── archives.py         # Extraccion rapida (7z nativo en RAM, zip, rar, gz)
│   ├── sqlite_handler.py   # Lector SQLite y conversor a .pkt v3.1
│   ├── txt_pkt_handler.py  # Parser de texto WPP, metricas y respaldo de builds
│   └── versions.py         # Deteccion de expansion y parche (Retail y Classic)
├── routers/
│   ├── parse_routes.py     # Endpoints de importacion, progreso y descarga
│   └── search_routes.py    # Endpoints de busqueda booleana, estadisticas y exportacion
└── static/
    ├── app.js              # Logica frontend y constructor dinamico de filtros
    └── styles.css          # Estilos interfaz oscura adaptable
```

## Requisitos

- **Python 3.10+**
- **WowPacketParser** compilado (`WowPacketParser.exe`).
- *(Recomendado)* **7-Zip** instalado en `C:\Program Files\7-Zip\7z.exe` para descompresion nativa en RAM a maxima velocidad.

## Instalacion y Uso

1. Clona este repositorio:
   ```bash
   git clone https://github.com/ReinosDeLeyenda/mi-wpp-web-parser
   cd mi-wpp-web-parser
   ```
2. Ejecuta **`start.bat`** con doble clic (instalara las dependencias de `requirements.txt` automaticamente y abrira `http://127.0.0.1:8000` en tu navegador).
3. Pulsa **Configuracion e Importacion** en la esquina superior derecha para indicar la ruta a `WowPacketParser.exe`, tu carpeta de sniffs, la carpeta temporal (**SSD o RAMDisk**) y el numero de hilos y limite de RAM. *(Puedes tomar `config.example.json` como referencia).*
