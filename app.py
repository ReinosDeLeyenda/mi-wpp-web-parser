from fastapi import FastAPI, Query, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
import sqlite3
import subprocess
import shutil
import re
import os

app = FastAPI()
DB_PATH = "sniffs.db"

class SettingsModel(BaseModel):
    wpp_path: str
    sniffs_dir: str
    temp_dir: str

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.executescript('''
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        );
        CREATE TABLE IF NOT EXISTS sniff_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE,
            parsed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS packets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER,
            packet_number INTEGER,
            direction TEXT,
            opcode TEXT,
            opcode_hex TEXT,
            timestamp TEXT,
            payload TEXT,
            FOREIGN KEY(file_id) REFERENCES sniff_files(id)
        );
        CREATE INDEX IF NOT EXISTS idx_opcode ON packets(opcode);
        CREATE INDEX IF NOT EXISTS idx_file_id ON packets(file_id);
    ''')
    return conn

@app.get("/api/settings")
def get_settings():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT key, value FROM settings")
    data = {row["key"]: row["value"] for row in c.fetchall()}
    conn.close()
    return {
        "wpp_path": data.get("wpp_path", ""),
        "sniffs_dir": data.get("sniffs_dir", ""),
        "temp_dir": data.get("temp_dir", os.path.abspath("temp"))
    }

@app.post("/api/settings")
def save_settings(settings: SettingsModel):
    conn = get_db()
    c = conn.cursor()
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('wpp_path', ?)", (settings.wpp_path.strip('" '),))
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('sniffs_dir', ?)", (settings.sniffs_dir.strip('" '),))
    c.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('temp_dir', ?)", (settings.temp_dir.strip('" '),))
    conn.commit()
    conn.close()
    return {"status": "ok"}

@app.get("/api/local-sniffs")
def list_local_sniffs():
    cfg = get_settings()
    sniffs_dir = cfg["sniffs_dir"]
    if not sniffs_dir or not os.path.isdir(sniffs_dir):
        return {"error": "La carpeta de origen no existe o no esta configurada.", "files": []}

    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT filename FROM sniff_files")
    imported = {row["filename"] for row in c.fetchall()}
    conn.close()

    files = []
    for f in os.listdir(sniffs_dir):
        if f.lower().endswith((".pkt", ".bin")):
            full_path = os.path.join(sniffs_dir, f)
            size_mb = round(os.path.getsize(full_path) / (1024 * 1024), 2)
            files.append({
                "filename": f,
                "size_mb": size_mb,
                "imported": f in imported
            })
    return {"files": files}

@app.post("/api/parse/{filename}")
def parse_sniff(filename: str):
    cfg = get_settings()
    wpp_path = cfg["wpp_path"]
    sniffs_dir = cfg["sniffs_dir"]
    temp_dir = cfg["temp_dir"]

    if not os.path.isfile(wpp_path):
        raise HTTPException(status_code=400, detail="Ruta a WowPacketParser.exe no valida.")

    src_pkt = os.path.join(sniffs_dir, filename)
    if not os.path.isfile(src_pkt):
        raise HTTPException(status_code=404, detail="Archivo sniff no encontrado.")

    os.makedirs(temp_dir, exist_ok=True)
    temp_pkt = os.path.join(temp_dir, filename)
    base_name = os.path.splitext(temp_pkt)[0]
    temp_txt = f"{base_name}_parsed.txt"

    try:
        shutil.copy2(src_pkt, temp_pkt)
        subprocess.run([wpp_path, temp_pkt], check=True)

        if not os.path.exists(temp_txt):
            raise HTTPException(status_code=500, detail="WPP termino pero no genero _parsed.txt.")

        conn = get_db()
        c = conn.cursor()

        c.execute("SELECT id FROM sniff_files WHERE filename = ?", (filename,))
        row = c.fetchone()
        if row:
            c.execute("DELETE FROM packets WHERE file_id = ?", (row[0],))
            file_id = row[0]
        else:
            c.execute("INSERT INTO sniff_files (filename) VALUES (?)", (filename,))
            file_id = c.lastrowid
        conn.commit()

        header_regex = re.compile(
            r"^(ServerToClient|ClientToServer):\s+(\S+)\s+\((0x[0-9A-Fa-f]+)\).*?Time:\s+([\d/:\.\s]+)\s+Number:\s+(\d+)"
        )

        packets_batch = []
        current_packet = None
        payload_lines = []
        total_inserted = 0

        with open(temp_txt, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                match = header_regex.match(line)
                if match:
                    if current_packet:
                        current_packet.append("\n".join(payload_lines).strip())
                        packets_batch.append(tuple(current_packet))

                    if len(packets_batch) >= 5000:
                        c.executemany('''
                            INSERT INTO packets (file_id, direction, opcode, opcode_hex, timestamp, packet_number, payload)
                            VALUES (?, ?, ?, ?, ?, ?, ?)
                        ''', packets_batch)
                        total_inserted += len(packets_batch)
                        packets_batch.clear()

                    direction, opcode, opcode_hex, timestamp, number = match.groups()
                    current_packet = [file_id, direction, opcode, opcode_hex, timestamp.strip(), int(number)]
                    payload_lines = []
                else:
                    if current_packet is not None:
                        payload_lines.append(line.rstrip())

            if current_packet:
                current_packet.append("\n".join(payload_lines).strip())
                packets_batch.append(tuple(current_packet))

            if packets_batch:
                c.executemany('''
                    INSERT INTO packets (file_id, direction, opcode, opcode_hex, timestamp, packet_number, payload)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', packets_batch)
                total_inserted += len(packets_batch)

        conn.commit()
        conn.close()
        return {"status": "ok", "packets_imported": total_inserted}

    finally:
        if os.path.exists(temp_pkt):
            os.remove(temp_pkt)
        if os.path.exists(temp_txt):
            os.remove(temp_txt)

@app.get("/api/files")
def get_files():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, filename, parsed_at FROM sniff_files ORDER BY parsed_at DESC")
    files = [dict(row) for row in c.fetchall()]
    conn.close()
    return {"files": files}

@app.get("/api/packets")
def search_packets(
    file_id: str = Query(""),
    opcode: str = Query(""),
    search: str = Query(""),
    direction: str = Query(""),
    limit: int = Query(50, le=500),
    offset: int = Query(0)
):
    conn = get_db()
    c = conn.cursor()

    query = "SELECT id, packet_number, direction, opcode, opcode_hex, timestamp, payload FROM packets WHERE 1=1"
    params = []

    if file_id:
        query += " AND file_id = ?"
        params.append(int(file_id))
    if opcode:
        query += " AND opcode LIKE ?"
        params.append(f"%{opcode}%")
    if direction:
        query += " AND direction = ?"
        params.append(direction)
    if search:
        query += " AND payload LIKE ?"
        params.append(f"%{search}%")

    query += " ORDER BY packet_number ASC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    c.execute(query, params)
    rows = [dict(row) for row in c.fetchall()]
    conn.close()
    return {"packets": rows}
@app.get("/", response_class=HTMLResponse)
def index():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()
@app.get("/api/browse-file")
def browse_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    path = filedialog.askopenfilename(
        title="Seleccionar WowPacketParser.exe",
        filetypes=[("Ejecutables", "*.exe"), ("Todos los archivos", "*.*")]
    )
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}

@app.get("/api/browse-folder")
def browse_folder():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    path = filedialog.askdirectory(title="Seleccionar carpeta")
    root.destroy()
    return {"path": path.replace("/", "\\") if path else ""}
