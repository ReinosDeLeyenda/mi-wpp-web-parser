(function () {
  const PARSERS = {};
  const LOADED_SCRIPTS = new Set();

  function readU32(bytes, off) {
    return ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0;
  }

  function readU16(bytes, off) {
    return ((bytes[off]) | (bytes[off + 1] << 8)) >>> 0;
  }

  function readI32(bytes, off) {
    return ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) | 0;
  }

  function readF32(bytes, off) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset + off, 4);
    return dv.getFloat32(0, true);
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
      return `${hexStr} (Type: Creature, Entry: ${Number((guid >> 24n) & 0xFFFFFFn)}, Low: ${Number(guid & 0xFFFFFFn)})`;
    } else if (highType === 0xF14 || highType === 0xF54) {
      return `${hexStr} (Type: Pet, Entry: ${Number((guid >> 24n) & 0xFFFFFFn)}, Low: ${Number(guid & 0xFFFFFFn)})`;
    } else if (highType === 0xF15 || highType === 0xF55) {
      return `${hexStr} (Type: Vehicle, Entry: ${Number((guid >> 24n) & 0xFFFFFFn)}, Low: ${Number(guid & 0xFFFFFFn)})`;
    } else if (highType === 0xF11 || highType === 0xF51) {
      return `${hexStr} (Type: GameObject, Entry: ${Number((guid >> 24n) & 0xFFFFFFn)}, Low: ${Number(guid & 0xFFFFFFn)})`;
    } else if (topByte <= 0x0F) {
      return `${hexStr} (Type: Player, Low: ${Number(guid & 0xFFFFFFFFn)})`;
    } else if (topByte >= 0x40 && topByte <= 0x4F) {
      return `${hexStr} (Type: Item, Low: ${(guid & 0x00FFFFFFFFFFFFFFn).toString()})`;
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


  function readGuid128(bytes, offset) {
    if (offset + 2 > bytes.length) return null;
    const loMask = bytes[offset++];
    const hiMask = bytes[offset++];
    let lo = 0n, hi = 0n;
    for (let i = 0; i < 8; i++) {
      if (loMask & (1 << i)) {
        if (offset >= bytes.length) return null;
        lo |= BigInt(bytes[offset++]) << BigInt(i * 8);
      }
    }
    for (let i = 0; i < 8; i++) {
      if (hiMask & (1 << i)) {
        if (offset >= bytes.length) return null;
        hi |= BigInt(bytes[offset++]) << BigInt(i * 8);
      }
    }
    const typeId = Number((hi >> 58n) & 0x3Fn);
    const entry = Number((lo >> 32n) & 0xFFFFFFn);
    const low = Number(lo & 0xFFFFFFFFn);
    const hex128 = "0x" + hi.toString(16).toUpperCase().padStart(16, "0") + lo.toString(16).toUpperCase().padStart(16, "0");
    const typeNames = { 2: "Player", 4: "Item", 8: "Creature", 9: "Pet", 10: "GameObject", 11: "DynamicObject", 12: "Corpse", 16: "Spell" };
    const tName = typeNames[typeId] || `Type_${typeId}`;
    const info = entry > 0 ? `${tName}, Entry: ${entry}, Low: ${low}` : `${tName}, Low: ${low}`;
    return { hex: hex128, formatted: `${hex128} (${info})`, offset };
  }

  function readFullGuid(bytes, offset) {
    if (offset + 8 > bytes.length) return null;
    const g = bytes.slice(offset, offset + 8);
    return { bytes: g, formatted: formatWowGuid(g), offset: offset + 8 };
  }


  function readPackedGuid128(bytes, offset) {
    if (offset + 2 > bytes.length) return null;
    const lowMask = bytes[offset++];
    const highMask = bytes[offset++];
    const lowBytes = new Uint8Array(8);
    const highBytes = new Uint8Array(8);
    for (let i = 0; i < 8; i++) {
      if (lowMask & (1 << i)) {
        if (offset >= bytes.length) return null;
        lowBytes[i] = bytes[offset++];
      }
    }
    for (let i = 0; i < 8; i++) {
      if (highMask & (1 << i)) {
        if (offset >= bytes.length) return null;
        highBytes[i] = bytes[offset++];
      }
    }
    const low64 = bytesToBigInt64(lowBytes);
    const high64 = bytesToBigInt64(highBytes);
    if (low64 === 0n && high64 === 0n) {
      return { formatted: "Empty (0x0)", offset };
    }
    const highHex = high64.toString(16).toUpperCase().padStart(16, "0");
    const lowHex = low64.toString(16).toUpperCase().padStart(16, "0");
    const guidType = Number((high64 >> 58n) & 0x3Fn);
    const typeNames = {
      0: "Null", 1: "Uniq", 2: "Player", 3: "Item", 4: "WorldTransaction",
      5: "StaticDoor", 6: "Transport", 7: "Conversation", 8: "Creature",
      9: "Vehicle", 10: "Pet", 11: "GameObject", 12: "DynamicObject",
      13: "AreaTrigger", 14: "Corpse", 15: "LootObject", 16: "SceneObject",
      17: "Scenario", 18: "AIGroup", 19: "DynamicDoor", 20: "ClientActor",
      21: "Vignette", 22: "CallForHelp", 23: "AIResource", 24: "AILock",
      25: "AILockTicket", 26: "ChatChannel", 27: "Party", 28: "Guild",
      29: "WowAccount", 30: "BNetAccount", 31: "GMTask", 32: "MobileSession",
      33: "RaidGroup", 34: "Spell", 35: "Mail", 36: "WebObj", 37: "LFGObject",
      38: "LFGTicket", 39: "ChatChannel", 40: "Character", 41: "GlobalAccount",
      42: "CommerceAccount", 43: "Auction", 44: "Artisan", 45: "Follower",
      46: "ChallengeMode", 47: "FollowerAbility", 48: "WorldState", 49: "Warband"
    };
    const tName = typeNames[guidType] || `Type_${guidType}`;
    const realmId = Number((high64 >> 42n) & 0x1FFFn);
    const entry = Number((high64 >> 6n) & 0x7FFFFFn);
    const extra = entry > 0 ? `, Entry: ${entry}` : "";
    return {
      formatted: `${tName}-${realmId}-${lowHex} (High: 0x${highHex}${extra})`,
      offset
    };
  }

  function extractHex(text) {
    if (!text) return null;
    const pipeRows = text.match(/^\s*\|\s*([0-9A-Fa-f]{2}(?:\s+[0-9A-Fa-f]{2})+)\s*\|[^|\r\n]*\|/gm);
    if (pipeRows && pipeRows.length > 0) {
      const hexTokens = new Array();
      for (const row of pipeRows) {
        const inner = row.replace(/^\s*\|/, "").split("|")[0].trim();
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
      if (mOff >= 0) target = text.slice(mOff);
      else return null;
    }
    target = target.replace(/\|[^\r\n]*\|/g, " ").replace(/\b[0-9A-Fa-f]{4,8}:/g, " ");
    const tokens = target.trim().split(/\s+/);
    const hexTokens = new Array();
    for (const t of tokens) {
      if (/^[0-9A-Fa-f]{2}$/.test(t)) hexTokens.push(t);
      else if (hexTokens.length > 0) break;
    }
    if (hexTokens.length < 4) return null;
    return Uint8Array.from(hexTokens.map(h => parseInt(h, 16)));
  }

  function buildBoxHtml(res) {
    const rowsHtml = res.fields.map(([k, v]) =>
      `<div style="display:flex;gap:8px;padding:2px 0;"><span style="color:#d2a8ff;min-width:210px;font-weight:bold;">${k}:</span><span style="color:#c9d1d9;">${v}</span></div>`
    ).join("");
    return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:rgba(163,113,247,0.14);border:1px solid rgba(163,113,247,0.6);border-left:4px solid #a371f7;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12.5px;color:#e6edf3;white-space:normal;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid rgba(163,113,247,0.3);">
        <strong style="color:#d2a8ff;font-size:13px;">\u{1F916} AI Guess \u2014 ${res.title}</strong>
        <span style="font-size:11px;color:#8b949e;">${res.consumed}</span>
      </div>
      ${rowsHtml}
    </div>`;
  }

  function detectMeta(text) {
    const mNamed = text.match(/\b((?:SMSG|CMSG)_[A-Z0-9_]+)\b/);
    let opcode = mNamed ? mNamed[1] : "";
    let dir = opcode.startsWith("CMSG_") ? "CMSG" : "SMSG";

    if (!opcode) {
      const mNumOp = text.match(/(?:ServerToClient|ClientToServer|Opcode)\s*:\s*(\d{2,5})\b/i);
      if (mNumOp) {
        opcode = "OP_" + mNumOp[1];
        dir = /ClientToServer/i.test(text) ? "CMSG" : "SMSG";
      }
    }

    const mBuild = text.match(/(?:_|\b)(16057|16357|49345|\d{5})(?:_|\b)/);
    const build = mBuild ? mBuild[1] : "";
    const mFolderVer = text.match(/\b(V\d{1,2})[\\/_]/i);
    let version = mFolderVer ? mFolderVer[1].toUpperCase() : "";
    if (!version && build) {
      const bNum = parseInt(build, 10);
      if (bNum <= 6141) version = "V1";
      else if (bNum <= 8606) version = "V2";
      else if (bNum <= 12340) version = "V3";
      else if (bNum <= 15595) version = "V4";
      else if (bNum <= 18414) version = "V5";
      else if (bNum <= 21742) version = "V6";
      else if (bNum <= 26972) version = "V7";
      else if (bNum <= 35662) version = "V8";
      else if (bNum === 48632 || (bNum >= 44000 && bNum <= 50000 && /V3_4|3\.4\./i.test(text))) version = "V3";
      else if (bNum <= 46293) version = "V9";
      else if (bNum <= 55664) version = "V10";
      else if (bNum <= 65000) version = "V11";
      else version = "V12";
    }
    return { version, build, dir, opcode };
  }

  function ensureModuleLoaded(version, build, dir, opcode) {
    if (!version || !build || !dir || !opcode) return Promise.resolve(false);
    const key = `${version}/${build}/${dir}/${opcode}`;
    if (PARSERS[key]) return Promise.resolve(true);
    if (LOADED_SCRIPTS.has(key)) return Promise.resolve(false);
    LOADED_SCRIPTS.add(key);

    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = `/static/ai_guess/${key}.js?v=7`;
      s.onload = () => resolve(!!PARSERS[key]);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }


  let GUESSED_CATALOG = {};

  async function refreshGuessedCatalog() {
    try {
      const r = await fetch("/api/ai-guessed-catalog", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) {
        const data = await r.json();
        if (data && typeof data === "object") {
          GUESSED_CATALOG = data;
        }
      }
    } catch (e) {}
  }
  refreshGuessedCatalog();

  window.WPP_AI_GUESS = {
    helpers: { readU32, readU16, readI32, readF32, bytesToBigInt64, formatWowGuid, readPackedGuid, readFullGuid, readGuid128 },
    refreshCatalog: refreshGuessedCatalog,
    register(version, build, dir, opcode, parserObj) {
      PARSERS[`${version}/${build}/${dir}/${opcode}`] = parserObj;
      if (!GUESSED_CATALOG[build]) GUESSED_CATALOG[build] = {};
      const cleanKey = opcode.replace(/^OP_/, "");
      GUESSED_CATALOG[build][cleanKey] = {
        isGuessed: true,
        guessedName: parserObj.guessedName || opcode
      };
    },
    getGuessedInfo(buildStr, opCode) {
      const modalTitle = document.querySelector("#build-opcodes-modal h3")?.textContent || "";
      const combinedB = `${buildStr || ""} ${modalTitle}`.trim();
      const mB = combinedB.match(/\b(\d{4,5})\b/);
      const b = mB ? mB[1] : "";
      const op = String(opCode || "").trim().replace(/^OP_/, "");
      const opDec = /^0x[0-9a-f]+$/i.test(op) ? String(parseInt(op, 16)) : op;

      const buildsToCheck = b ? [b] : Object.keys(GUESSED_CATALOG);
      for (const bk of buildsToCheck) {
        if (GUESSED_CATALOG[bk]) {
          if (GUESSED_CATALOG[bk][op]) return GUESSED_CATALOG[bk][op];
          if (GUESSED_CATALOG[bk][opDec]) return GUESSED_CATALOG[bk][opDec];
        }
      }
      const dynamicKey = Object.keys(PARSERS).find(k =>
        (!b || k.includes(`/${b}/`)) && (k.endsWith(`/${op}`) || k.endsWith(`/OP_${op}`) || k.endsWith(`/OP_${opDec}`))
      );
      if (dynamicKey) {
        return { isGuessed: true, guessedName: PARSERS[dynamicKey].guessedName || op };
      }
      return { isGuessed: false, guessedName: "" };
    }
  };

  function runRegisteredParser(meta, rawText, bytes) {
    const key = `${meta.version}/${meta.build}/${meta.dir}/${meta.opcode}`;
    const candidates = PARSERS[key] ? new Array(PARSERS[key]) : Object.values(PARSERS).filter(p => p.opcode === meta.opcode);
    for (const p of candidates) {
      for (const sliceStart of new Array(0, 2)) {
        const sub = sliceStart === 0 ? bytes : bytes.slice(sliceStart);
        try {
          const res = p.parse(sub, rawText);
          if (res) return buildBoxHtml(res);
        } catch (e) {}
      }
    }
    return "";
  }

  window.renderAiGuessHtml = function (pkt) {
    if (!pkt || !pkt.payload) return "";
    const fullText = `${pkt.opcode || ""} ${pkt.opcode_hex || ""}\n${pkt.payload}`;
    const meta = detectMeta(fullText);
    const bytes = extractHex(pkt.payload);
    if (bytes) {
      const html = runRegisteredParser(meta, fullText, bytes);
      if (html) return html;
    }
    return "";
  };

  async function resolveAiGuessForContainer(containerEl, rawText, fileId, filename, pktNum, opcodeHex) {
    if (!containerEl || containerEl.querySelector(".wpp-ai-guess-box") || containerEl.dataset.aiChecking === "1") return;
    const meta = detectMeta(rawText);
    if (!meta.opcode) return;

    containerEl.dataset.aiChecking = "1";
    const loaderEl = document.createElement("div");
    loaderEl.className = "wpp-ai-guess-loading";
    loaderEl.style.cssText = "margin:6px 10px 10px 10px;background:rgba(163,113,247,0.08);border:1px dashed rgba(163,113,247,0.45);border-left:4px solid #a371f7;border-radius:8px;padding:8px 14px;font-family:monospace;font-size:12px;color:#d2a8ff;white-space:normal;";
    loaderEl.textContent = `\u{23F3} AI Guess: Analizando paquete (${meta.opcode})...`;
    containerEl.appendChild(loaderEl);

    try {
      const loaded = await ensureModuleLoaded(meta.version, meta.build, meta.dir, meta.opcode);
      const hasAnyParser = loaded || Object.values(PARSERS).some(p => p.opcode === meta.opcode);
      if (!hasAnyParser) return;

      let bytes = extractHex(rawText);
      if (!bytes && (fileId || filename) && pktNum !== "") {
        loaderEl.textContent = `\u{23F3} AI Guess: Extrayendo bytes crudos del sniff para ${meta.opcode}...`;
        const q = fileId ? `file_id=${encodeURIComponent(fileId)}` : `filename=${encodeURIComponent(filename)}`;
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
        const html = runRegisteredParser(meta, rawText, bytes);
        if (html) {
          containerEl.insertAdjacentHTML("beforeend", html);
        }
      }
    } finally {
      loaderEl.remove();
      delete containerEl.dataset.aiChecking;
    }
  }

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
    resolveAiGuessForContainer(exCol, fullText, "", mFile ? mFile[1].trim() : "", mNum ? mNum[1] : "", mOp ? mOp[0] : "");
  }, 250);

  document.addEventListener("click", (e) => {
    const hdr = e.target.closest(".packet-header");
    if (!hdr) return;
    const pktEl = hdr.parentElement;
    if (!pktEl || pktEl.querySelector(".wpp-ai-guess-box")) return;
    const txt = pktEl.textContent || "";
    const pageCtx = (document.body.innerText.slice(0, 600) + "\n" + txt);
    const fileId = pktEl.dataset.fileId || (typeof selectedFileId !== "undefined" ? selectedFileId : "");
    const pktNum = pktEl.dataset.pktNum || (txt.match(/#(\d+)/)?.[1] || "");
    const mOp = txt.match(/0x[0-9A-Fa-f]{2,4}/);
    resolveAiGuessForContainer(pktEl, pageCtx, fileId, "", pktNum, mOp ? mOp[0] : "");
  });

  // Catalogo de opcodes resueltos por AI Guess y nombres reales de opcodes numericos por build
})();
