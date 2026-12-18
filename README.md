# WPP Sniff Explorer

Interfaz web ligera respaldada por **SQLite** y **FastAPI** para parsear, almacenar y consultar capturas de paquetes de World of Warcraft (`.pkt` / `.bin`) utilizando [TrinityCore/WowPacketParser](https://github.com).

## Características

- **Sin modificar WPP:** Funciona como envoltorio sobre las compilaciones oficiales de `WowPacketParser.exe`, facilitando las actualizaciones de opcodes.
- **Almacenamiento en SQLite:** Importa los paquetes decodificados a una base de datos local indexada (`sniffs.db`) en modo WAL para consultas rápidas y limpia automáticamente los archivos `.txt` temporales.
- **Configuración desde la interfaz:** Selección visual de rutas mediante el explorador nativo de Windows (ejecutable WPP, carpeta origen de sniffs y carpeta temporal).
- **Modo Privacidad:** Enmascara automáticamente rutas de usuario (`%USERPROFILE%`) en la interfaz para compartir capturas de pantalla de forma segura.
- **Filtros instantáneos:** Búsqueda por archivo importado, dirección (`SMSG` / `CMSG`), nombre de Opcode y contenido del paquete (GUIDs, Spell IDs, NPCs, etc.).

## Requisitos

- **Python 3.10+** (con soporte `tkinter` estándar para los selectores de carpetas).
- **.NET Runtime** requerido por tu versión de [WowPacketParser](https://github.com).

## Instalación y Uso

1. **Clona el repositorio:**
   ```bash
   git clone https://github.com
   cd tu-repositorio
   ```

2. **Instala las dependencias:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Inicia el servidor web:**
   ```bash
   python -m uvicorn app:app --reload
   ```

4. **Abre el navegador:**
   Accede a `http://127.0.0.1:8000`, abre el panel **Configuracion e Importacion**, selecciona tus rutas y pulsa **Parsear e Importar** en cualquiera de tus sniffs.

## Configuración recomendada de WPP

En tu archivo `WowPacketParser.dll.config`, asegúrate de tener habilitada la salida de texto para que el importador pueda leer los paquetes:

```xml
<add key="OutputFlag" value="1" />
```

## Licencia

Distribuido bajo licencia MIT. Consulta [TrinityCore/WowPacketParser](https://github.com) para los términos de licencia del parser.
