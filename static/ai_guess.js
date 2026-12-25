(function () {
  const PARSERS = [];

  function readU32(bytes, off) {
    return ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0;
  }

  function bytesToBigInt64(bytes) {
    let val = 0n;
    for (let i = 7; i >= 0; i--) {
      val = (val << 8n) | BigInt(bytes[i]);
    }
    return val;
  }

  function formatWowGuid(bytes) {
    const guid = bytesToBigInt64(bytes);
    if (guid === 0n) return "0x0000000000000000 (Empty)";

    const hexStr = "0x" + guid.toString(16).toUpperCase().padStart(16, "0");
    const highGuid = Number((guid >> 48n) & 0xFFFFn);
    const highType = Number((guid >> 52n) & 0xFFFn);
    const topByte = Number((guid >> 56n) & 0xFFn);

    if (highType === 0xF13 || highType === 0xF53) {
      const entry = Number((guid >> 24n) & 0xFFFFFFn);
      const low = Number(guid & 0xFFFFFFn);
      return `${hexStr} (Type: Creature, Entry: ${entry}, Low: ${low})`;
    } else if (highType === 0xF14 || highType === 0xF54) {
      const entry = Number((guid >> 24n) & 0xFFFFFFn);
      const low = Number(guid & 0xFFFFFFn);
      return `${hexStr} (Type: Pet, Entry: ${entry}, Low: ${low})`;
    } else if (highType === 0xF15 || highType === 0xF55) {
      const entry = Number((guid >> 24n) & 0xFFFFFFn);
      const low = Number(guid & 0xFFFFFFn);
      return `${hexStr} (Type: Vehicle, Entry: ${entry}, Low: ${low})`;
    } else if (highType === 0xF11 || highType === 0xF51) {
      const entry = Number((guid >> 24n) & 0xFFFFFFn);
      const low = Number(guid & 0xFFFFFFn);
      return `${hexStr} (Type: GameObject, Entry: ${entry}, Low: ${low})`;
    } else if (topByte === 0x00 || topByte === 0x06 || topByte === 0x07) {
      const low = guid & 0x00FFFFFFFFFFFFFFn;
      return `${hexStr} (Type: Player, Low: ${low.toString()})`;
    } else if (topByte === 0x40 || topByte === 0x46 || topByte === 0x47) {
      const low = guid & 0x00FFFFFFFFFFFFFFn;
      return `${hexStr} (Type: Item, Low: ${low.toString()})`;
    }
    return `${hexStr} (Type: Unknown [0x${highGuid.toString(16).toUpperCase().padStart(4, "0")}])`;
  }

  function readPackedGuid(bytes, offset) {
    if (offset >= bytes.length) return null;
    const mask = bytes[offset++];
    const g = new Uint8Array(8);
    for (let i = 0; i < 8; i++) {
      if (mask & (1 << i)) {
        if (offset >= bytes.length) return null;
        g[i] = bytes[offset++];
      }
    }
    return { bytes: g, formatted: formatWowGuid(g), offset };
  }

  function readFullGuid(bytes, offset) {
    if (offset + 8 > bytes.length) return null;
    const g = bytes.slice(offset, offset + 8);
    return { bytes: g, formatted: formatWowGuid(g), offset: offset + 8 };
  }

  // 1. SMSG_PLAY_SPELL_VISUAL_KIT (0x0230) - Build 16357
  PARSERS.push({
    id: "SMSG_PLAY_SPELL_VISUAL_KIT_16357",
    match(headerText, bytes) {
      return /SMSG_PLAY_SPELL_VISUAL_KIT|0x0230/i.test(headerText) && bytes.length === 19;
    },
    parse(bytes) {
      let off = 0;
      const mask = bytes[off++];
      const gMask = Array.from({ length: 8 }, (_, i) => (mask >> i) & 1);
      const gBytes = new Uint8Array(8);
      const readXor = (idx) => {
        if (gMask[idx]) {
          if (off >= bytes.length) throw new Error("EOF");
          gBytes[idx] = bytes[off++] ^ 1;
        }
      };
      const kitType = readU32(bytes, off); off += 4;
      readXor(0); readXor(2);
      const spellVisualKitId = readU32(bytes, off); off += 4;
      readXor(6);
      const duration = readU32(bytes, off); off += 4;
      readXor(3); readXor(4); readXor(5); readXor(1); readXor(7);
      if (off !== bytes.length) return null;
      return {
        title: "SMSG_PLAY_SPELL_VISUAL_KIT (Build 16357)",
        consumed: `${off} / ${bytes.length} bytes`,
        fields: [
          ["Guid", formatWowGuid(gBytes)],
          ["SpellVisualKitId", `${spellVisualKitId}`],
          ["KitType", `${kitType}`],
          ["Duration", `${duration}`]
        ]
      };
    }
  });

  // 2. SMSG_SPELL_GO - Build 16057 (100% verificado con 7 variantes de Cast Flags)
  PARSERS.push({
    id: "SMSG_SPELL_GO_16057",
    match(headerText, bytes) {
      return /SMSG_SPELL_GO/i.test(headerText) && bytes.length >= 25;
    },
    parse(bytes) {
      let off = 0;
      const caster = readPackedGuid(bytes, off); if (!caster) return null; off = caster.offset;
      const unit = readPackedGuid(bytes, off); if (!unit) return null; off = unit.offset;
      if (off + 17 > bytes.length) return null;
      const castCount = bytes[off++];
      const spellId = readU32(bytes, off); off += 4;
      const castFlags = readU32(bytes, off); off += 4;
      const time1 = readU32(bytes, off); off += 4;
      const time2 = readU32(bytes, off); off += 4;

      if (off >= bytes.length) return null;
      const hitCount = bytes[off++];
      const hits = [];
      for (let i = 0; i < hitCount; i++) {
        const hg = readFullGuid(bytes, off);
        if (!hg) return null;
        hits.push(hg.formatted);
        off = hg.offset;
      }

      if (off >= bytes.length) return null;
      const missCount = bytes[off++];
      const misses = [];
      for (let i = 0; i < missCount; i++) {
        const mg = readFullGuid(bytes, off);
        if (!mg) return null;
        off = mg.offset;
        if (off >= bytes.length) return null;
        const missType = bytes[off++];
        misses.push(`${mg.formatted} (MissType: ${missType})`);
        if (missType === 11 && off < bytes.length) off += 1;
      }

      if (off + 4 > bytes.length) return null;
      const targetFlags = readU32(bytes, off); off += 4;
      let targetStr = "0x0000000000000000 (Empty)";
      if (targetFlags & 0x2) {
        const tg = readPackedGuid(bytes, off);
        if (!tg) return null;
        targetStr = tg.formatted;
        off = tg.offset;
      }

      const fields = [
        ["Caster GUID", caster.formatted],
        ["Caster Unit GUID", unit.formatted],
        ["Spell ID", `${spellId}`],
        ["Cast Flags", `0x${castFlags.toString(16).toUpperCase()} (${castFlags})`],
        ["Hit GUIDs", hits.length ? hits.join(" | ") : "None"]
      ];
      if (misses.length) {
        fields.push(["Miss GUIDs", misses.join(" | ")]);
      }
      fields.push(["Target GUID", targetStr]);

      // Flag 0x00000800 (PredictedPower): 1 byte tipo/cooldown + 4 bytes valor de poder
      if ((castFlags & 0x00000800) && off + 5 <= bytes.length) {
        const powerType = bytes[off++];
        const predictedPower = readU32(bytes, off);
        off += 4;
        fields.push(["Predicted Power (Flag 0x800)", `Type/Cooldown: ${powerType}, Value: ${predictedPower}`]);
      }

      // Flag 0x00000100 (Unknown7): 4 bytes (uint32) finales (tolera 3B si el 0x00 final fue recortado)
      if ((castFlags & 0x00000100) && (off + 4 <= bytes.length || off + 3 === bytes.length)) {
        const b3 = (off + 4 <= bytes.length) ? bytes[off + 3] : 0;
        const extraUint32 = ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (b3 << 24)) >>> 0;
        off = Math.min(bytes.length, off + 4);
        fields.push(["Extra Uint32 (Flag 0x100 / Unknown7)", `${extraUint32} (0x${extraUint32.toString(16).toUpperCase().padStart(8, "0")})`]);
      }

      const rem = bytes.length - off;
      if (rem > 0 && rem <= 16) {
        const tailHex = Array.from(bytes.slice(off)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
        fields.push([`Unparsed Trailing Bytes (${rem}B)`, tailHex]);
        off = bytes.length;
      }

      if (off !== bytes.length) return null;
      return {
        title: "SMSG_SPELL_GO (Build 16057)",
        consumed: `${off} / ${bytes.length} bytes`,
        fields
      };
    }
  });

  window.WPP_AI_GUESS = {
    register(parserObj) { PARSERS.push(parserObj); }
  };

  function extractHex(text) {
    if (!text) return null;
    // Caso tabla de WPP: "| F3 E5 6A ... | . . j ... |"
    const pipeRows = text.match(/^\s*\|\s*([0-9A-Fa-f]{2}(?:\s+[0-9A-Fa-f]{2})+)\s*\|[^|\r\n]*\|/gm);
    if (pipeRows && pipeRows.length > 0) {
      const hexTokens = [];
      for (const row of pipeRows) {
        const inner = row.replace(/^\s*\|/, "").split("|")[0].trim();
        // Saltar la fila de cabecera de indices "00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F"
        if (/^00\s+01\s+02\s+03\s+04\s+05\s+06\s+07\s+08\s+09\s+0A\s+0B\s+0C\s+0D\s+0E\s+0F$/i.test(inner)) continue;
        hexTokens.push(...inner.split(/\s+/));
      }
      if (hexTokens.length >= 4) return Uint8Array.from(hexTokens.map(h => parseInt(h, 16)));
    }

    let target = text;
    const idx = text.search(/Raw Data\s*:/i);
    if (idx >= 0) {
      target = text.slice(idx + text.slice(idx).indexOf(":") + 1);
    } else {
      const mOff = text.search(/^[0-9A-Fa-f]{4,8}:\s*[0-9A-Fa-f]{2}/m);
      if (mOff >= 0) {
        target = text.slice(mOff);
      } else {
        return null;
      }
    }
    target = target.replace(/\|[^\r\n]*\|/g, " ").replace(/\b[0-9A-Fa-f]{4,8}:/g, " ");
    const tokens = target.trim().split(/\s+/);
    const hexTokens = [];
    for (const t of tokens) {
      if (/^[0-9A-Fa-f]{2}$/.test(t)) {
        hexTokens.push(t);
      } else if (hexTokens.length > 0) {
        break;
      }
    }
    if (hexTokens.length < 4) return null;
    return Uint8Array.from(hexTokens.map(h => parseInt(h, 16)));
  }


  function buildBoxHtml(res) {
    const rowsHtml = res.fields.map(([k, v]) =>
      `<div style="display:flex;gap:8px;padding:2px 0;"><span style="color:#d2a8ff;min-width:190px;font-weight:bold;">${k}:</span><span style="color:#c9d1d9;">${v}</span></div>`
    ).join("");
    return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:rgba(163,113,247,0.14);border:1px solid rgba(163,113,247,0.6);border-left:4px solid #a371f7;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12.5px;color:#e6edf3;white-space:normal;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid rgba(163,113,247,0.3);">
        <strong style="color:#d2a8ff;font-size:13px;">\u{1F916} AI Guess \u2014 ${res.title}</strong>
        <span style="font-size:11px;color:#8b949e;">${res.consumed}</span>
      </div>
      ${rowsHtml}
    </div>`;
  }

  function runParsersOnBytes(headerText, bytes) {
    for (const sliceStart of new Array(0, 2)) {
      const sub = sliceStart === 0 ? bytes : bytes.slice(sliceStart);
      for (const p of PARSERS) {
        try {
          if (p.match(headerText, sub)) {
            const res = p.parse(sub);
            if (res) return buildBoxHtml(res);
          }
        } catch (e) {}
      }
    }
    return "";
  }

  window.renderAiGuessHtml = function (pkt) {
    if (!pkt || !pkt.payload) return "";
    const headerText = `${pkt.opcode || ""} ${pkt.opcode_hex || ""}\n${pkt.payload}`;
    const bytes = extractHex(pkt.payload);
    if (bytes) {
      const html = runParsersOnBytes(headerText, bytes);
      if (html) return html;
    }
    return "";
  };

  async function resolveAiGuessForContainer(containerEl, rawText, fileId, filename, pktNum, opcodeHex, isModal) {
    if (!containerEl || containerEl.querySelector(".wpp-ai-guess-box") || containerEl.dataset.aiChecking === "1") return;
    if (!/SMSG_PLAY_SPELL_VISUAL_KIT|0x0230|SMSG_SPELL_GO/i.test(rawText)) return;

    containerEl.dataset.aiChecking = "1";
    try {
      let bytes = extractHex(rawText);
      if (!bytes && (fileId || filename) && pktNum !== "") {
        const q = fileId
          ? `file_id=${encodeURIComponent(fileId)}`
          : `filename=${encodeURIComponent(filename)}`;
        const r = await fetch(`/api/packet-raw-hex?${q}&packet_number=${encodeURIComponent(pktNum)}&opcode_hex=${encodeURIComponent(opcodeHex || "")}`);
        if (r.ok) {
          const d = await r.json();
          if (d && d.hex) {
            const toks = d.hex.trim().split(/\s+/).filter(t => /^[0-9A-Fa-f]{2}$/.test(t));
            if (toks.length >= 4) bytes = Uint8Array.from(toks.map(h => parseInt(h, 16)));
          }
        }
      }

      if (bytes) {
        const html = runParsersOnBytes(rawText, bytes);
        if (html) {
          containerEl.insertAdjacentHTML("beforeend", html);
          return;
        }
        const hexPreview = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
        containerEl.insertAdjacentHTML("beforeend", `<div class="wpp-ai-guess-box" style="margin:${isModal ? '12px 0 0 0' : '6px 10px 10px 10px'};background:#21262d;border-left:4px solid #d29922;padding:8px 12px;font-family:monospace;font-size:11.5px;color:#c9d1d9;white-space:pre-wrap;word-break:break-all;">\u{1F916} AI Guess (${bytes.length}B):\n${hexPreview}</div>`);
        return;
      }

      containerEl.insertAdjacentHTML("beforeend", `<div class="wpp-ai-guess-box" style="margin:${isModal ? '12px 0 0 0' : '6px 10px 10px 10px'};background:#21262d;border-left:4px solid #8b949e;padding:6px 10px;font-family:monospace;font-size:11.5px;color:#8b949e;white-space:normal;">\u{1F916} AI Guess: Sin bytes crudos disponibles para este paquete.</div>`);
    } finally {
      delete containerEl.dataset.aiChecking;
    }
  }

  // 1. Hook para el Modal de Opcodes por Build (#build-op-example-col)
  setInterval(() => {
    const exCol = document.getElementById("build-op-example-col");
    if (!exCol || exCol.querySelector(".wpp-ai-guess-box")) return;
    const rawTxt = exCol.textContent || "";
    if (rawTxt.length < 25 || /Cargando ejemplo|Haz clic en cualquier opcode/i.test(rawTxt)) return;
    const title = document.querySelector("#build-opcodes-modal h3")?.textContent || "";
    const fullText = title + "\n" + rawTxt;
    const mFile = rawTxt.match(/(?:Archivo|File)\s*:\s*([^\r\n]+)/i);
    const mNum = rawTxt.match(/\bNumber\s*:\s*(\d+)/i);
    const mOp = fullText.match(/0x[0-9A-Fa-f]{2,4}/);
    resolveAiGuessForContainer(exCol, fullText, "", mFile ? mFile[1].trim() : "", mNum ? mNum[1] : "", mOp ? mOp[0] : "", true);
  }, 250);

  // 2. Hook para el Buscador Principal (.packet)
  document.addEventListener("click", (e) => {
    const hdr = e.target.closest(".packet-header");
    if (!hdr) return;
    const pktEl = hdr.parentElement;
    if (!pktEl || pktEl.querySelector(".wpp-ai-guess-box")) return;
    const txt = pktEl.textContent || "";
    const fileId = pktEl.dataset.fileId || (typeof selectedFileId !== "undefined" ? selectedFileId : "");
    const pktNum = pktEl.dataset.pktNum || (txt.match(/#(\d+)/)?.[1] || "");
    const mOp = txt.match(/0x[0-9A-Fa-f]{2,4}/);
    resolveAiGuessForContainer(pktEl, txt, fileId, "", pktNum, mOp ? mOp[0] : "", false);
  });
})();
