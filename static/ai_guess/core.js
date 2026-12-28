(function () {
  const PARSERS = {};
  const loading = new Map();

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

  function escapeText(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function buildBoxHtml(res) {
    const rowsHtml = res.fields.map(([k, v]) =>
      `<div style="display:flex;gap:8px;padding:2px 0;"><span style="color:#d2a8ff;min-width:210px;font-weight:bold;">${escapeText(k)}:</span><span style="color:#c9d1d9;">${escapeText(v)}</span></div>`
    ).join("");
    return `<div class="wpp-ai-guess-box" style="margin:6px 10px 10px 10px;background:rgba(163,113,247,0.14);border:1px solid rgba(163,113,247,0.6);border-left:4px solid #a371f7;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:12.5px;color:#e6edf3;white-space:normal;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid rgba(163,113,247,0.3);">
        <strong style="color:#d2a8ff;font-size:13px;">\u{1F916} AI Guess \u2014 ${escapeText(res.title)}</strong>
        <span style="font-size:11px;color:#8b949e;">${escapeText(res.consumed)}</span>
      </div>
      ${rowsHtml}
    </div>`;
  }

  async function loadParser(buildText, direction, opcode) {
    await ensureCatalog();
    if (!["ServerToClient", "ClientToServer"].includes(direction)) return;
    const dir = direction === "ServerToClient" ? "SMSG" : "CMSG";
    const op = String(opcode).replace(/^OP_/, "");
    if (!/^(?:\d+|(?:CMSG|SMSG)_[A-Z0-9_]+)$/.test(op)) return;
    if (!/^\d+$/.test(op) && !op.startsWith(dir + "_")) return;
    const build = String(buildText).match(/\d{4,6}/g)?.find(n => GUESSED_CATALOG[n]?.[op]);
    if (!build) return;
    const version = GUESSED_CATALOG[build][op].version ||
      (["47720", "48632", "49345"].includes(build) ? "V3" : build === "15211" ? "V4" : "V5");
    if (!/^V\d+$/.test(version)) return;
    const key = [version, build, dir, /^\d+$/.test(op) ? "OP_" + op : op].join("/");
    if (PARSERS[key]) return PARSERS[key];
    if (!loading.has(key)) {
      const task = new Promise(resolve => {
        const script = document.createElement("script");
        script.src = `/static/ai_guess/${key}.js?v=24`;
        const deadline = setTimeout(() => script.onerror(), 15000);
        script.onload = script.onerror = () => {
          clearTimeout(deadline);
          loading.delete(key);
          script.remove();
          resolve(PARSERS[key]);
        };
        document.head.appendChild(script);
      });
      loading.set(key, task);
    }
    return loading.get(key);
  }

  let GUESSED_CATALOG = {};

  let catalogReady;
  function ensureCatalog() {
    return catalogReady ??= refreshGuessedCatalog();
  }

  async function refreshGuessedCatalog() {
    try {
      const r = await fetch("/api/ai-guessed-catalog", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) {
        const data = await r.json();
        if (data && typeof data === "object") {
          GUESSED_CATALOG = data;
          return;
        }
      }
    } catch (error) {
      console.warn("Could not load decoder catalog", error);
    }
    catalogReady = null;
  }
  ensureCatalog();

  window.WPP_AI_GUESS = {
    helpers: { readU32, readU16, readI32, readF32, bytesToBigInt64, formatWowGuid, readPackedGuid, readFullGuid, readGuid128 },
    refreshCatalog: refreshGuessedCatalog,
    register(version, build, dir, opcode, parserObj) {
      PARSERS[`${version}/${build}/${dir}/${opcode}`] = parserObj;
      if (!GUESSED_CATALOG[build]) GUESSED_CATALOG[build] = {};
      const cleanKey = opcode.replace(/^OP_/, "");
      GUESSED_CATALOG[build][cleanKey] = {
        version, isGuessed: true,
        guessedName: parserObj.guessedName || opcode
      };
    },
    getCatalog() {
      return GUESSED_CATALOG;
    },
    async exportGuessedHtml() {
      const btn = document.getElementById("btn-export-guessed-html");
      const t = window.WPP_I18N?.t || (text => text);
      const lang = window.WPP_I18N?.current || 'en';
      const origLabel = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = t("Exporting…"); }

      let overlay = document.getElementById("wpp-ai-export-spinner");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "wpp-ai-export-spinner";
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(13,17,23,0.82);z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#d2a8ff;font-family:sans-serif;";
        overlay.innerHTML = `<div style="width:46px;height:46px;border:4px solid rgba(163,113,247,0.25);border-top-color:#a371f7;border-radius:50%;animation:wppSpin 0.85s linear infinite;margin-bottom:14px;"></div><div id="wpp-ai-spinner-txt" style="font-size:15px;font-weight:600;">Decoding opcode examples…</div><style>@keyframes wppSpin{to{transform:rotate(360deg)}}</style>`;
        document.body.appendChild(overlay);
      }
      overlay.style.display = "flex";
      await new Promise(r => setTimeout(r, 40));

      try {
        await ensureCatalog();
        const resp = await fetch("/api/export-guessed-examples", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ catalog: GUESSED_CATALOG || {} })
        });
        if (!resp.ok) throw new Error(String(resp.status));
        const data = await resp.json();
        const items = data.items || [];

        const escHtml = (s) => String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

        const label = text => escHtml(t(text));
        let rowsHtml = "";
        for (const item of items) {
          const isNum = /^\d+$/.test(item.opcode);
          const hexTag = isNum ? ` (0x${Number(item.opcode).toString(16).toUpperCase().padStart(4, "0")})` : "";
          const rawHeader = `${item.opcode}${hexTag}`;
          const parsed = await decodeExample(item.build, item).catch(() => null);

          let guessedBlockHtml = "";
          if (parsed && parsed.fields && parsed.fields.length) {
            const fieldRows = parsed.fields.map(([k, v]) =>
              `<tr><td class="fk">${escHtml(k)}</td><td class="fv">${escHtml(v)}</td></tr>`
            ).join("");
            guessedBlockHtml = `
              <div class="g-title">${escHtml(parsed.title)}</div>
              <div class="g-sub">${label('Consumed')} ${escHtml(parsed.consumed || "")}</div>
              <table class="inner-tbl"><tbody>${fieldRows}</tbody></table>`;
          } else {
            guessedBlockHtml = `
              <div class="g-title">${escHtml(item.guessed_name)} [${escHtml(rawHeader)}]</div>
              <div class="g-sub">${label('Catalog match')} (${escHtml(item.build)})</div>`;
          }

          rowsHtml += `
          <tr>
            <td class="col-left">
              <div class="op-badge-raw">${label('Original')} ${escHtml(rawHeader)} <span class="bld-tag">${escHtml(item.build)}</span></div>
              ${item.file ? `<div class="file-tag">${escHtml(item.file)}</div>` : ""}
              <pre class="pkt-pre">${escHtml(item.packet_text)}</pre>
            </td>
            <td class="col-right">
              <div class="op-badge-ai">&#129302; ${label('Guessed')} ${escHtml(item.guessed_name)}</div>
              ${guessedBlockHtml}
            </td>
          </tr>`;
        }

        const docHtml = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<title>${label('Opcode comparison')}</title>
<style>
  body { background:#0d1117; color:#c9d1d9; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; margin:0; padding:24px; }
  .wrap { max-width:1440px; margin:0 auto; }
  header { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #30363d; padding-bottom:14px; margin-bottom:20px; }
  h1 { margin:0; font-size:20px; color:#d2a8ff; }
  .meta { color:#8b949e; font-size:13px; }
  table.main-tbl { width:100%; border-collapse:collapse; table-layout:fixed; background:#161b22; border:1px solid #30363d; border-radius:8px; overflow:hidden; }
  table.main-tbl > thead th { background:#1c2128; padding:12px 16px; text-align:left; font-size:12px; text-transform:uppercase; letter-spacing:0.6px; border-bottom:1px solid #30363d; }
  th.th-left { color:#ff7b72; width:52%; border-right:1px solid #30363d; }
  th.th-right { color:#7ee787; width:48%; }
  table.main-tbl > tbody > tr > td { vertical-align:top; padding:14px 16px; border-bottom:1px solid #30363d; }
  td.col-left { border-right:1px solid #30363d; background:#0f1319; }
  td.col-right { background:#141922; }
  .op-badge-raw { font-weight:700; color:#ff7b72; font-size:13px; margin-bottom:6px; font-family:ui-monospace,Consolas,monospace; }
  .bld-tag { background:#21262d; color:#8b949e; padding:2px 6px; border-radius:4px; font-size:11px; margin-left:6px; }
  .file-tag { color:#8b949e; font-size:11px; margin-bottom:8px; word-break:break-all; }
  .pkt-pre { margin:0; padding:10px; background:#090c10; border:1px solid #21262d; border-radius:6px; font-family:ui-monospace,Consolas,monospace; font-size:11px; line-height:1.45; overflow-x:auto; color:#c9d1d9; white-space:pre; }
  .op-badge-ai { font-weight:700; color:#7ee787; font-size:13px; margin-bottom:6px; font-family:ui-monospace,Consolas,monospace; }
  .g-title { color:#d2a8ff; font-weight:600; font-size:13px; margin-bottom:4px; }
  .g-sub { color:#8b949e; font-size:11px; margin-bottom:10px; }
  table.inner-tbl { width:100%; border-collapse:collapse; background:#0d1117; border:1px solid #30363d; border-radius:6px; overflow:hidden; }
  table.inner-tbl td { padding:6px 10px; border-bottom:1px solid #21262d; font-size:12px; font-family:ui-monospace,Consolas,monospace; word-break:break-word; }
  td.fk { color:#8b949e; width:36%; border-right:1px solid #21262d; }
  td.fv { color:#e6edf3; width:64%; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>&#129302; ${label('Opcode comparison')}</h1>
    <div class="meta">${label('Compared packets')}: <strong>${items.length}</strong> | ${new Date().toLocaleString(lang)}</div>
  </header>
  <table class="main-tbl">
    <thead>
      <tr>
        <th class="th-left">${label('Original WPP dump')}</th>
        <th class="th-right">${label('Estimated decoding')}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</div>
</body>
</html>`;

        const blob = new Blob([docHtml], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "guessed_opcodes_comparison.html";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (e) {
        alert(t("Could not export opcode comparison.") + " " + e.message);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origLabel; }
        const ov = document.getElementById("wpp-ai-export-spinner");
        if (ov) ov.style.display = "none";
      }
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
  function buildFullByteBreakdown(bytes, rawText, startOffset = 0) {
    const extraFields = [];
    const wppLines = String(rawText || "")
      .split(/\r?\n/)
      .filter(l => l.trim() && !/^(ServerToClient|ClientToServer):/.test(l.trim()) && !/^\|/.test(l.trim()) && !/^at WowPacketParser/.test(l.trim()));

    if (wppLines.length) {
      extraFields.push(["WPP Pre-Parsed Lines", wppLines.slice(0, 12).join(" | ")]);
    }

    if (bytes.length === 0) {
      extraFields.push(["Payload Structure", "Empty packet (0 bytes)"]);
      return extraFields;
    }

    // Desglose completo en palabras de 4 bytes (Uint32 / Float32)
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const maxWords = Math.min(Math.floor((bytes.length - startOffset) / 4), 24);
    for (let w = 0; w < maxWords; w++) {
      const off = startOffset + w * 4;
      const u32 = dv.getUint32(off, true);
      const f32 = dv.getFloat32(off, true);
      const hexW = "0x" + u32.toString(16).toUpperCase().padStart(8, "0");
      const fStr = (Number.isFinite(f32) && Math.abs(f32) >= 0.001 && Math.abs(f32) <= 1000000)
        ? ` | float: ${f32.toFixed(3)}`
        : "";
      extraFields.push([`Offset +0x${off.toString(16).toUpperCase().padStart(2, "0")} (4B)`, `${u32} (${hexW})${fStr}`]);
    }

    const rem = (bytes.length - startOffset) - maxWords * 4;
    if (rem > 0) {
      const tailOff = startOffset + maxWords * 4;
      const tailHex = Array.from(bytes.slice(tailOff, Math.min(bytes.length, tailOff + 32)))
        .map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      extraFields.push([`Remaining Bytes (+0x${tailOff.toString(16).toUpperCase()})`, `${tailHex}${rem > 32 ? ` ... (+${rem - 32}B)` : ""}`]);
    }

    const txt = new TextDecoder("latin1").decode(bytes);
    const strs = (txt.match(/[A-Za-z0-9_\/\-\.\:\!\?\@\#\^ ]{4,}/g) || []).map(s => s.trim()).filter(Boolean);
    if (strs.length) {
      extraFields.push(["ASCII Strings", strs.slice(0, 8).join(" | ")]);
    }
    return extraFields;
  }

  async function decodeExample(build, example, fileId) {
    const text = example.packet_text || "";
    const header = text.match(/(ServerToClient|ClientToServer):\s*([A-Za-z0-9_]+)/);
    const op = example.opcode || header?.[2];
    const direction = example.direction || header?.[1];
    if (!direction || !op) return;
    const parser = await loadParser(build, direction, op);
    if (!parser) return;
    let bytes = extractHex(text);
    const packet = example.packet_number ?? text.match(/\bNumber\s*:\s*(\d+)/i)?.[1];
    if (!bytes && packet != null && (fileId || example.source_file)) {
      const params = new URLSearchParams(fileId ? {file_id: fileId} : {filename: example.source_file});
      params.set("packet_number", packet);
      params.set("opcode_hex", example.hex || "");
      const response = await fetch("/api/packet-raw-hex?" + params);
      if (response.ok) {
        const data = await response.json();
        if (data.hex) bytes = Uint8Array.from(data.hex.trim().split(/\s+/), h => parseInt(h, 16));
      }
    }
    if (!bytes) return;
    const result = parser.parse(bytes, text);
    if (!result) return;
    return {
      title: result.title || op,
      consumed: result.consumed || `${bytes.length} bytes`,
      fields: [...(result.fields || []), ...buildFullByteBreakdown(bytes, text)]
    };
  }

  async function renderExample(container, build, example) {
    if (container.querySelector(".wpp-ai-guess-box, .wpp-ai-guess-loading")) return;
    const loader = document.createElement("div");
    loader.className = "wpp-ai-guess-loading";
    loader.textContent = "Decoding packet…";
    container.appendChild(loader);
    try {
      const result = await decodeExample(build, example, container.dataset.fileId);
      if (result && loader.parentNode === container) loader.insertAdjacentHTML("afterend", buildBoxHtml(result));
    } catch (error) {
      console.warn("Packet decode failed", error);
    } finally {
      loader.remove();
    }
  }

  window.WPP_AI_GUESS.renderExample = renderExample;
  window.WPP_AI_GUESS.renderPacket = (container, file, pkt) => renderExample(container, file, {
    packet_text: pkt.payload, direction: pkt.direction, opcode: pkt.opcode,
    hex: pkt.opcode_hex, packet_number: pkt.packet_number
  });

  window.registerAiGuessParser = function (cfg) {
    if (!cfg || !cfg.opcode || typeof cfg.parse !== "function") return;
    const build = String(cfg.build || "16057");
    const dir = String(cfg.dir || "SMSG").toUpperCase();
    const version = build.startsWith("16") || build.startsWith("17") || build.startsWith("18") ? "V5" : "V4";
    const h = window.WPP_AI_GUESS && window.WPP_AI_GUESS.helpers ? window.WPP_AI_GUESS.helpers : {};

    function makeReader(bytes) {
      let off = 0;
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return {
        get offset() { return off; },
        remaining() { return Math.max(0, bytes.length - off); },
        skip(n) { off = Math.min(bytes.length, off + n); },
        seek(pos) { off = Math.max(0, Math.min(bytes.length, pos)); },
        readUint8() { if (off + 1 > bytes.length) return 0; return bytes[off++]; },
        readInt8() { if (off + 1 > bytes.length) return 0; const v = view.getInt8(off); off += 1; return v; },
        readUint16() { if (off + 2 > bytes.length) return 0; const v = view.getUint16(off, true); off += 2; return v; },
        readInt16() { if (off + 2 > bytes.length) return 0; const v = view.getInt16(off, true); off += 2; return v; },
        readUint32() { if (off + 4 > bytes.length) return 0; const v = view.getUint32(off, true); off += 4; return v; },
        readInt32() { if (off + 4 > bytes.length) return 0; const v = view.getInt32(off, true); off += 4; return v; },
        readUint64() {
          if (off + 8 > bytes.length) return { low: 0, high: 0, big: 0n, hex: "0x0000000000000000", str: "0x0000000000000000" };
          const lo = view.getUint32(off, true), hi = view.getUint32(off + 4, true); off += 8;
          const big = (BigInt(hi) << 32n) | BigInt(lo);
          const hex = "0x" + big.toString(16).toUpperCase().padStart(16, "0");
          return { low: lo, high: hi, big, hex, str: h.formatWowGuid ? h.formatWowGuid(big) : hex };
        },
        readFloat() { if (off + 4 > bytes.length) return 0; const v = view.getFloat32(off, true); off += 4; return v; },
        readPackedGuid() {
          if (h.readPackedGuid) {
            const res = h.readPackedGuid(bytes, off);
            if (res) { off = res.offset; return { guid: res.guid, hex: res.hex, str: res.str || res.hex }; }
          }
          if (off >= bytes.length) return { guid: 0n, hex: "0x0", str: "0x0" };
          const mask = bytes[off++]; let val = 0n;
          for (let i = 0; i < 8; i++) if ((mask & (1 << i)) && off < bytes.length) val |= BigInt(bytes[off++]) << BigInt(i * 8);
          const hex = "0x" + val.toString(16).toUpperCase().padStart(16, "0");
          return { guid: val, hex, str: h.formatWowGuid ? h.formatWowGuid(val) : hex };
        },
        readCString() {
          let s = "";
          while (off < bytes.length && bytes[off] !== 0) s += String.fromCharCode(bytes[off++]);
          if (off < bytes.length && bytes[off] === 0) off++;
          return s;
        },
        readBytes(n) { const end = Math.min(bytes.length, off + n); const slice = bytes.slice(off, end); off = end; return slice; }
      };
    }

    window.WPP_AI_GUESS.register(version, build, dir, cfg.opcode, {
      opcode: cfg.opcode,
      parse(bytes) {
        const ctx = { bytes, reader: makeReader(bytes), build, dir, opcode: cfg.opcode };
        return cfg.parse(ctx);
      }
    });
  };

})();
