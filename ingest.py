import sqlite3
import subprocess
import re
import sys
import os

# Ajusta esta ruta a tu ejecutable oficial de WowPacketParser
WPP_PATH = r"C:\Ruta\A\WowPacketParser.exe"
DB_PATH = "sniffs.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("PRAGMA journal_mode = WAL;")
    c.execute("PRAGMA synchronous = NORMAL;")
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS sniff_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE,
            parsed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    c.execute('''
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
        )
    ''')
    c.execute('CREATE INDEX IF NOT EXISTS idx_opcode ON packets(opcode)')
    c.execute('CREATE INDEX IF NOT EXISTS idx_file_id ON packets(file_id)')
    conn.commit()
    return conn

def run_wpp(pkt_file):
    print(f"[1/3] Ejecutando WPP sobre {pkt_file}...")
    subprocess.run([WPP_PATH, pkt_file], check=True)
    base_name = os.path.splitext(pkt_file)[0]
    txt_file = f"{base_name}_parsed.txt"
    if not os.path.exists(txt_file):
        raise FileNotFoundError(f"No se encontró el archivo generado: {txt_file}")
    return txt_file

def parse_txt_to_sqlite(txt_file, pkt_filename, conn):
    c = conn.cursor()
    
    # Si el archivo ya existía, limpiamos sus paquetes anteriores para reimportar
    c.execute("SELECT id FROM sniff_files WHERE filename = ?", (pkt_filename,))
    row = c.fetchone()
    if row:
        c.execute("DELETE FROM packets WHERE file_id = ?", (row[0],))
        file_id = row[0]
    else:
        c.execute("INSERT INTO sniff_files (filename) VALUES (?)", (pkt_filename,))
        file_id = c.lastrowid
    conn.commit()

    header_regex = re.compile(
        r"^(ServerToClient|ClientToServer):\s+(\S+)\s+\((0x[0-9A-Fa-f]+)\).*?Time:\s+([\d/:\.\s]+)\s+Number:\s+(\d+)"
    )

    packets_batch = []
    current_packet = None
    payload_lines = []

    print("[2/3] Importando paquetes a SQLite...")
    with open(txt_file, "r", encoding="utf-8", errors="replace") as f:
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

    conn.commit()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Uso: python ingest.py <ruta_al_archivo.pkt>")
        sys.exit(1)

    pkt_path = sys.argv[1]
    conn = init_db()
    txt_path = run_wpp(pkt_path)
    parse_txt_to_sqlite(txt_path, os.path.basename(pkt_path), conn)
    conn.close()

    print("[3/3] Eliminando archivo .txt temporal...")
    os.remove(txt_path)
    print("¡Listo! Ya puedes consultarlo en la web.")
