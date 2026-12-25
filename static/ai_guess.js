(function () {
  const PARSERS = [];

  function readU32(bytes, off) {
    return ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0;
  }

  function hex64(bytes) {
    let out = "0x";
    for (let i = 7; i >= 0; i--) {
      out += bytes[i].toString(16).toUpperCase().padStart(2, "0");
    }
    return out;
  }

  function extractMopEntry(bytes) {
    return ((bytes[4]) | (bytes[5] << 8) | ((bytes[6] & 0x0F) << 16)) >>> 0;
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
    return { bytes: g, hex: hex64(g), entry: extractMopEntry(g), offset };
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
          ["Guid", `${hex64(gBytes)} (Entry: ${extractMopEntry(gBytes)})`],
          ["SpellVisualKitId", `${spellVisualKitId}`],
          ["KitType", `${kitType}`],
          ["Duration", `${duration}`]
        ]
      };
    }
  });

  // 2. SMSG_SPELL_GO - Build 16057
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
      off += 8;

      if (off >= bytes.length) return null;
      const hitCount = bytes[off++];
      const hits = [];
      for (let i = 0; i < hitCount; i++) {
        const hg = readPackedGuid(bytes, off);
        if (!hg) return null;
        hits.push(`${hg.hex} (Entry: ${hg.entry})`);
        off = hg.offset;
      }

      if (off >= bytes.length) return null;
      const missCount = bytes[off++];
      for (let i = 0; i < missCount; i++) {
        const mg = readPackedGuid(bytes, off);
        if (!mg) return null;
        off = mg.offset;
        if (off >= bytes.length) return null;
        const missReason = bytes[off++];
        if (missReason === 11) off += 4;
      }

      if (off + 4 > bytes.length) return null;
      const targetFlags = readU32(bytes, off); off += 4;
      let targetStr = "None";
      if (targetFlags & 0x2) {
        const tg = readPackedGuid(bytes, off);
        if (!tg) return null;
        targetStr = `${tg.hex} (Entry: ${tg.entry})`;
        off = tg.offset;
      }

      const fields = [
        ["Caster GUID", `${caster.hex} (Entry: ${caster.entry})`],
        ["Spell ID", `${spellId}`],
        ["Cast Flags", `0x${castFlags.toString(16).toUpperCase()} (${castFlags})`],
        ["Hit GUIDs", hits.length ? hits.join(", ") : "None"],
        ["Target GUID", targetStr]
      ];

      if ((castFlags & 0x040) && off + 4 <= bytes.length) {
        const powerVal = readU32(bytes, off); off += 4;
        fields.push(["Power / Flag 0x040", `${powerVal}`]);
      }

      if ((castFlags & 0x00040000) && off + 1 <= bytes.length) {
        const runeMask = bytes[off++];
        fields.push(["Rune / Resource Mask (Flag 0x40000)", `0x${runeMask.toString(16).toUpperCase().padStart(2, "0")}`]);
      }

      const rem = bytes.length - off;
      if (rem === 4) {
        const extraVal = readU32(bytes, off); off += 4;
        fields.push(["Extra Uint32 (Flag 0x008)", `${extraVal} (0x${extraVal.toString(16).toUpperCase().padStart(8, "0")})`]);
      } else if (rem === 3) {
        const val24 = (bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16)) >>> 0;
        const hex24 = Array.from(bytes.slice(off)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
        fields.push(["Extra Uint24 / CastCounter (Flag 0x800000)", `${val24} (0x${val24.toString(16).toUpperCase().padStart(6, "0")} | ${hex24})`]);
        off += 3;
      } else if (rem > 0 && rem <= 16) {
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

  window.renderAiGuessHtml = function (pkt) {
    if (!pkt || !pkt.payload) return "";
    const bytes = extractHex(pkt.payload);
    if (!bytes) return "";
    const headerText = `${pkt.opcode || ""} ${pkt.opcode_hex || ""}\n${pkt.payload}`;
    for (const p of PARSERS) {
      try {
        if (p.match(headerText, bytes)) {
          const res = p.parse(bytes);
          if (res) {
            const rowsHtml = res.fields.map(([k, v]) =>
              `<div style="display:flex;gap:8px;padding:2px 0;"><span style="color:#d2a8ff;min-width:190px;font-weight:bold;">${k}:</span><span style="color:#c9d1d9;">${v}</span></div>`
            ).join("");
            return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:rgba(163,113,247,0.14);border:1px solid rgba(163,113,247,0.6);border-left:4px solid #a371f7;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12.5px;color:#e6edf3;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid rgba(163,113,247,0.3);">
                <strong style="color:#d2a8ff;font-size:13px;">\u{1F916} AI Guess \u2014 ${res.title}</strong>
                <span style="font-size:11px;color:#8b949e;">${res.consumed}</span>
              </div>
              ${rowsHtml}
            </div>`;
          }
        }
      } catch (e) {}
    }
    if (/SMSG_PLAY_SPELL_VISUAL_KIT|0x0230|SMSG_SPELL_GO/i.test(headerText)) {
      return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:#21262d;border-left:4px solid #d29922;padding:8px 12px;font-family:monospace;font-size:12px;color:#e6edf3;">\u{1F916} AI Guess (Debug): opcode=${pkt.opcode} | hexBytes=${bytes ? bytes.length : 0} | first4=${bytes ? Array.from(bytes.slice(0,4)).map(b=>b.toString(16)).join(" ") : "none"}</div>`;
    }
    return "";
  };

  // Enganche automatico para el modal de Opcodes por Build (#build-op-example-col)
  async function checkBuildOpcodeModalExample() {
    const exCol = document.getElementById("build-op-example-col");
    if (!exCol || exCol.querySelector(".wpp-ai-guess-box") || exCol.dataset.aiChecking === "1") return;
    const rawTxt = exCol.textContent || "";
    if (!rawTxt || rawTxt.length < 25 || /Cargando ejemplo|Haz clic en cualquier opcode/i.test(rawTxt)) return;

    const buildTitle = document.querySelector("#build-opcodes-modal h3")?.textContent || "";
    const headerText = buildTitle + "\n" + rawTxt;
    if (!/SMSG_PLAY_SPELL_VISUAL_KIT|0x0230|SMSG_SPELL_GO/i.test(headerText)) return;

    exCol.dataset.aiChecking = "1";
    try {
      let bytes = extractHex(rawTxt);
      if (!bytes) {
        const mFile = rawTxt.match(/(?:Archivo|File)\s*:\s*([^\r\n]+)/i);
        const mNum = rawTxt.match(/\bNumber\s*:\s*(\d+)/i);
        const mOp = headerText.match(/0x[0-9A-Fa-f]{2,4}/);
        if (mFile && mNum) {
          const fn = mFile[1].trim();
          const pktNum = mNum[1];
          const opHex = mOp ? mOp[0] : "";
          const r = await fetch(`/api/packet-raw-hex?filename=${encodeURIComponent(fn)}&packet_number=${encodeURIComponent(pktNum)}&opcode_hex=${encodeURIComponent(opHex)}`);
          if (r.ok) {
            const d = await r.json();
            if (d && d.hex) {
              const toks = d.hex.trim().split(/\s+/).filter(t => /^[0-9A-Fa-f]{2}$/.test(t));
              if (toks.length >= 4) bytes = Uint8Array.from(toks.map(h => parseInt(h, 16)));
            }
          }
        }
      }

      if (bytes) {
        const html = runParsersOnBytes(headerText, bytes);
        if (html) {
          exCol.insertAdjacentHTML("beforeend", html);
          return;
        }
      }

      const box = document.createElement("div");
      box.className = "wpp-ai-guess-box";
      box.style.cssText = "margin-top:12px;background:#21262d;border-left:4px solid #8b949e;padding:6px 10px;font-family:monospace;font-size:11.5px;color:#8b949e;white-space:normal;";
      box.textContent = "\u{1F916} AI Guess: No se encontraron bytes binarios .pkt disponibles para este ejemplo.";
      exCol.appendChild(box);
    } finally {
      delete exCol.dataset.aiChecking;
    }
  }

  setInterval(checkBuildOpcodeModalExample, 250);


  function buildBoxHtml(res) {
    const rowsHtml = res.fields.map(([k, v]) =>
      `<div style="display:flex;gap:8px;padding:2px 0;"><span style="color:#d2a8ff;min-width:190px;font-weight:bold;">${k}:</span><span style="color:#c9d1d9;">${v}</span></div>`
    ).join("");
    return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:rgba(163,113,247,0.14);border:1px solid rgba(163,113,247,0.6);border-left:4px solid #a371f7;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12.5px;color:#e6edf3;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid rgba(163,113,247,0.3);">
        <strong style="color:#d2a8ff;font-size:13px;">\u{1F916} AI Guess \u2014 ${res.title}</strong>
        <span style="font-size:11px;color:#8b949e;">${res.consumed}</span>
      </div>
      ${rowsHtml}
    </div>`;
  }

  function tryParseWithOffsetFallback(headerText, bytes) {
    for (const sliceStart of [0, 2]) {
      const sub = sliceStart === 0 ? bytes : bytes.slice(sliceStart);
      for (const p of PARSERS) {
        try {
          if (p.match(headerText, sub)) {
            const res = p.parse(sub);
            if (res) return res;
          }
        } catch (e) {}
      }
    }
    return null;
  }

  function runParsersOnBytes(headerText, bytes) {
    const res = tryParseWithOffsetFallback(headerText, bytes);
    if (res) return buildBoxHtml(res);
    return "";
  }

  window.fetchAiGuessForPacket = async function (pktEl, fileId, pktNum, headerText) {
    if (!pktEl || pktEl.dataset.aiFetched === "1") return;
    pktEl.dataset.aiFetched = "1";
    try {
      const opHex = (headerText.match(/0x[0-9A-Fa-f]{2,4}/) || [""])[0];
      const r = await fetch(`/api/packet-raw-hex?file_id=${encodeURIComponent(fileId)}&packet_number=${encodeURIComponent(pktNum)}&opcode_hex=${encodeURIComponent(opHex)}`);
      const d = await r.json();
      if (d && d.hex) {
        const toks = d.hex.trim().split(/\s+/).filter(t => /^[0-9A-Fa-f]{2}$/.test(t));
        if (toks.length >= 4) {
          const bytes = Uint8Array.from(toks.map(h => parseInt(h, 16)));
          const html = runParsersOnBytes(headerText, bytes);
          if (html) {
            pktEl.insertAdjacentHTML("beforeend", html);
            return;
          }
          pktEl.insertAdjacentHTML("beforeend", `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:#21262d;border-left:4px solid #d29922;padding:8px 12px;font-family:monospace;font-size:11.5px;color:#c9d1d9;white-space:pre-wrap;word-break:break-all;">\u{1F916} AI Guess (${bytes.length} bytes leídos del .pkt, sin plantilla exacta):\n${d.hex}</div>`);
          return;
        }
      }
      pktEl.insertAdjacentHTML("beforeend", `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:#21262d;border-left:4px solid #8b949e;padding:6px 10px;font-family:monospace;font-size:11.5px;color:#8b949e;">\u{1F916} AI Guess: Sin bytes crudos disponibles (${d?.status || r.status})</div>`);
    } catch (e) {}
  };

  document.addEventListener("click", (e) => {
    const hdr = e.target.closest(".packet-header");
    if (!hdr) return;
    const pktEl = hdr.parentElement;
    if (!pktEl || pktEl.querySelector(".wpp-ai-guess-box")) return;
    const txt = pktEl.textContent || "";
    if (!/SMSG_PLAY_SPELL_VISUAL_KIT|0x0230|SMSG_SPELL_GO/i.test(txt)) return;
    const fileId = pktEl.dataset.fileId || (typeof selectedFileId !== "undefined" ? selectedFileId : "");
    const pktNum = pktEl.dataset.pktNum || (txt.match(/#(\d+)/)?.[1] || "");
    if (fileId && pktNum !== "") {
      window.fetchAiGuessForPacket(pktEl, fileId, pktNum, txt);
    }
  });

})();
