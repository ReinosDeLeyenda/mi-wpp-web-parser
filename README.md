# WPP Sniff Explorer

Visor e indexador web local de alta velocidad para paquetes de **World of Warcraft** decodificados con **WowPacketParser (WPP)**.

## Caracteristicas Principales

- **Indexacion Ligera en SQLite:** Extrae unicamente los metadatos clave (`Opcode`, `ID Hex`, `Timestamp` y entidades como `SpellID`, `Entry`, `QuestID`, `ItemID`, `MapID`) reduciendo el tamano de la base de datos en mas de un 95% frente a los volcados de texto crudos.
- **Decodificacion Bajo Demanda:** Al abrir un sniff especifico para inspeccionar su contenido, extrae y decodifica el archivo al vuelo con enlaces directos a **Wowhead**.
- **Soporte Recursivo y Comprimidos Anidados:** Navega subdirectorios y procesa archivos `.pkt`, `.bin`, `.txt` (ya parseados por WPP) y contenedores `.zip`, `.7z`, `.rar` o `.gz` incluso anidados en varios niveles.
- **Clasificacion por Expansion y Parche:** Deteccion automatica de expansion (Classic hasta Midnight) y subparche (`3.0`, `3.3`, `7.3`, `11.2`, etc.).
- **Busqueda Global en Tiempo Real:** Filtra por nombre de opcode (con autocompletado inteligente), ID hexadecimal (`0x...`) o IDs de entidad a traves de todas tus expansiones.
- **Detector de Duplicados y Filtro de Ruido:** Ignora automaticamente opcodes masivos de movimiento continuo (`SMSG_ON_MONSTER_MOVE`, `SMSG_MOVE_UPDATE`, etc.) y detecta sniffs duplicados por huella.
- **Privacidad Local:** Las rutas del sistema se guardan exclusivamente en `config.json` (excluido en `.gitignore`) con modo de enmascaramiento visual en pantalla.

## Requisitos

- **Python 3.10+**
- **WowPacketParser** compilado (`WowPacketParser.exe`).
- *(Opcional)* WinRAR / UnRAR en el `PATH` del sistema si vas a extraer archivos `.rar`.

## Instalacion y Uso

1. Clona este repositorio:
   ```bash
   git clone https://github.com
   cd wpp-sniff-explorer
   ```
2. Ejecuta **`start.bat`** con doble clic (instalara las dependencias de `requirements.txt` automaticamente y abrira `http://127.0.0.1:8000` en tu navegador).
3. Pulsa **Configuracion e Importacion** en la esquina superior derecha para indicar la ruta a `WowPacketParser.exe`, tu carpeta de sniffs y la carpeta temporal. *(Puedes tomar `config.example.json` como referencia).*
