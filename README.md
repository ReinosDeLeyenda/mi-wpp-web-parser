# WPP Sniff Explorer

Visor e indexador web local de alta velocidad para paquetes de **World of Warcraft** decodificados con **WowPacketParser (WPP)**.

## Caracteristicas Principales

- **Indexacion Ligera Deduplicada (SQLite):** Almacena unicamente el resumen por archivo (`Opcode`, `ID Hex`, conteo de apariciones y entidades clave como `SpellID`, `Entry`, `QuestID`, `ItemID`, `MapID`), reduciendo en mas de un 95% el espacio en disco frente a los volcados completos.
- **Decodificacion Bajo Demanda y Enlaces a Wowhead:** Al abrir un sniff especifico para inspeccionar sus paquetes, extrae y decodifica el archivo al vuelo convirtiendo cada ID en un enlace clicable directo a **Wowhead**.
- **Procesamiento Multi-Hilo Configurable:** Soporta ejecucion paralela configurable desde la interfaz web (**1 a 64 hilos**, `8` por defecto) con cancelacion segura y reanudacion inteligente (omite archivos ya indexados).
- **Soporte Multi-Formato y Comprimidos Anidados:** Navega subdirectorios mostrando el progreso `parseados/totales` y procesa archivos `.pkt`, `.bin`, `.txt` (ya parseados por WPP), bases de datos `.sqlite`/`.db` (con conversion automatica permanente a `.pkt` v3.1) y archivos comprimidos `.zip`, `.7z`, `.rar` o `.gz` incluso anidados.
- **Clasificacion por Expansion y Parche:** Deteccion automatica de expansion (Classic hasta Midnight) y subparche (`1.12`, `3.3`, `7.3`, `11.2`, etc.) configurable en `wow_versions.json`.
- **Busqueda Global en Tiempo Real:** Filtra por nombre de opcode (con autocompletado inteligente), ID hexadecimal (`0x...`) o IDs de entidad a traves de todas tus expansiones.
- **Detector de Duplicados y Filtro de Ruido:** Ignora automaticamente opcodes masivos de movimiento continuo (`SMSG_ON_MONSTER_MOVE`, `SMSG_MOVE_UPDATE`, etc.) y detecta sniffs duplicados por distribucion de opcodes.
- **Privacidad Local:** Las rutas del sistema se guardan exclusivamente en `config.json` (excluido en `.gitignore`) con modo de enmascaramiento visual en pantalla.

## Estructura del Proyecto

- `app.py` — Servidor FastAPI y rutas de la API REST.
- `database.py` — Conexion SQLite (modo WAL), bloqueo de escritura concurrente y configuracion (`config.json`).
- `parser_engine.py` — Motor de descompresion anidada, conversor `.sqlite` -> `.pkt` 3.1, indexado y carga bajo demanda.
- `wow_versions.json` — Definicion de expansiones, subparches y rangos de *builds*.
- `index.html` & `static/` — Interfaz web SPA (`styles.css` y `app.js`).
- `start.bat` — Lanzador automatico para Windows.

## Requisitos

- **Python 3.10+**
- **WowPacketParser** compilado (`WowPacketParser.exe`).
- *(Opcional)* WinRAR / UnRAR en el `PATH` del sistema si vas a extraer archivos `.rar`.

## Instalacion y Uso

1. Clona este repositorio:
   ```bash
   git clone https://github.com/ReinosDeLeyenda/mi-wpp-web-parser
   cd wpp-sniff-explorer
   ```
2. Ejecuta **`start.bat`** con doble clic (instalara las dependencias de `requirements.txt` automaticamente y abrira `http://127.0.0.1:8000` en tu navegador).
3. Pulsa **Configuracion e Importacion** en la esquina superior derecha para indicar la ruta a `WowPacketParser.exe`, tu carpeta de sniffs, la carpeta temporal y el numero de hilos (`1-64`). *(Puedes tomar `config.example.json` como referencia).*
