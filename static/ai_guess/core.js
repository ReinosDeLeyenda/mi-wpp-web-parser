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

  function readFullGuid(bytes, offset) {
    if (offset + 8 > bytes.length) return null;
    const g = bytes.slice(offset, offset + 8);
    return { bytes: g, formatted: formatWowGuid(g), offset: offset + 8 };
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

    const mBuild = text.match(/\b(16057|16357|\d{5})\b/);
    const build = mBuild ? mBuild[1] : "";
    let version = "";
    if (build) {
      const bNum = parseInt(build, 10);
      if (bNum <= 6141) version = "V1";
      else if (bNum <= 8606) version = "V2";
      else if (bNum <= 12340) version = "V3";
      else if (bNum <= 15595) version = "V4";
      else if (bNum <= 18414) version = "V5";
      else if (bNum <= 21742) version = "V6";
      else if (bNum <= 26972) version = "V7";
      else if (bNum <= 35662) version = "V8";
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

  window.WPP_AI_GUESS = {
    helpers: { readU32, readU16, readI32, readF32, bytesToBigInt64, formatWowGuid, readPackedGuid, readFullGuid },
    register(version, build, dir, opcode, parserObj) {
      PARSERS[`${version}/${build}/${dir}/${opcode}`] = parserObj;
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
  const GUESSED_CATALOG = {
    "15211": {
      "MSG_MOVE_HEARTBEAT": "MSG_MOVE_HEARTBEAT",
      "5157": "SMSG_MOVE_UPDATE",
      "3383": "SMSG_SPELL_EXECUTE_LOG",
      "3357": "SMSG_SPELL_COOLDOWN",
      "1307": "SMSG_POWER_UPDATE",
      "8997": "CMSG_MOVE_HEARTBEAT_ALT",
      "3809": "SMSG_ON_MONSTER_MOVE",
      "19857": "SMSG_AURA_UPDATE",
      "27995": "SMSG_SPELL_FAILED_OTHER",
      "11597": "SMSG_HIGHEST_THREAT_UPDATE",
      "28153": "SMSG_SPELL_ENERGIZE_LOG",
      "19887": "SMSG_CANCEL_COMBAT",
      "7344": "SMSG_MOVE_SPLINE_SET_RUN_SPEED",
      "7169": "SMSG_MOVE_SET_RUN_SPEED",
      "3104": "SMSG_COMBAT_LOG_ACK",
      "961": "CMSG_TIME_SYNC_RESPONSE",
      "25947": "SMSG_ATTACK_STOP",
      "19923": "SMSG_SPELL_NON_MELEE_DAMAGE_LOG",
      "19869": "SMSG_THREAT_CLEAR",
      "28035": "SMSG_ATTACKER_STATE_UPDATE",
      "19741": "SMSG_AI_REACTION",
      "5172": "SMSG_MOVE_SET_WALK_SPEED",
      "3617": "SMSG_MOVE_SET_SWIM_SPEED",
      "1125": "SMSG_MONSTER_MOVE_TRANSPORT",
      "3409": "SMSG_UNIT_HEALTH_FREQUENT",
      "11585": "CMSG_SET_SELECTION",
      "3697": "SMSG_MOVE_SET_FLIGHT_SPEED",
      "8545": "CMSG_MOVE_START_FORWARD",
      "9541": "SMSG_AURA_POINTS_DEPLETED",
      "19943": "SMSG_SPELL_HEAL_LOG",
      "805": "CMSG_MOVE_STOP",
      "10501": "CMSG_MOVE_SET_FACING",
      "3281": "SMSG_MOVE_SET_TURN_RATE",
      "5124": "SMSG_MOVE_SET_PITCH_RATE",
      "5333": "SMSG_MOVE_TELEPORT",
      "CMSG_LOG_DISCONNECT": "CMSG_LOG_DISCONNECT",
      "SMSG_ON_MONSTER_MOVE": "SMSG_ON_MONSTER_MOVE",
      "3600": "SMSG_MOVE_SET_RUN_BACK_SPEED",
      "3189": "SMSG_MOVE_SPLINE_SET_WALK_SPEED",
      "16458": "CMSG_REQUEST_GUILD_ROSTER",
      "264": "SMSG_GUILD_BANK_LIST",
      "3588": "SMSG_MOVE_SPLINE_SET_SWIM_SPEED",
      "7824": "SMSG_MOVE_SPLINE_SET_FLIGHT_SPEED",
      "19863": "SMSG_INITIAL_SPELLS",
      "2336": "CMSG_MOVE_START_STRAFE_LEFT",
      "7365": "SMSG_PET_ACTION_FEEDBACK",
      "1780": "SMSG_CANCEL_AUTO_REPEAT",
      "11593": "CMSG_KEEP_ALIVE_EMPTY",
      "3429": "SMSG_REALM_SPLIT",
      "17889": "SMSG_GUILD_RANKS",
      "17887": "SMSG_QUEST_GIVER_STATUS",
      "7172": "SMSG_UNIT_SPELLCAST_INTERRUPTED",
      "449": "CMSG_MOVE_START_STRAFE_RIGHT",
      "353": "CMSG_MOVE_STOP_STRAFE",
      "19725": "CMSG_PING_EMPTY",
      "897": "CMSG_MOVE_START_TURN_LEFT",
      "1765": "SMSG_MOVE_FORCE_RUN_SPEED_CHANGE",
      "8965": "CMSG_MOVE_FORCE_RUN_SPEED_CHANGE_ACK",
      "19787": "CMSG_QUERY_CREATURE",
      "11643": "SMSG_QUERY_CREATURE_RESPONSE_ALT",
      "10724": "CMSG_MOVE_STOP_TURN",
      "3583": "SMSG_SPELL_CHANNEL_START",
      "10912": "CMSG_SET_ACTIONBAR_TOGGLES",
      "9701": "SMSG_UNIT_POWER_UPDATE",
      "25915": "SMSG_SPELL_FAILED_CAST",
      "480": "CMSG_QUERY_TIME",
      "3729": "SMSG_QUERY_TIME_RESPONSE",
      "7348": "SMSG_WEATHER_UPDATE",
      "1552": "SMSG_MOVE_FORCE_RUN_BACK_SPEED_CHANGE",
      "10660": "CMSG_MOVE_FORCE_RUN_BACK_SPEED_CHANGE_ACK",
      "19715": "SMSG_QUEST_UPDATE_ADD_CREDIT",
      "2852": "CMSG_REQUEST_VEHICLE_EXIT",
      "7797": "SMSG_CLEAR_TARGET_NOTIFY",
      "3089": "SMSG_TALENTS_INFO",
      "1104": "SMSG_SPELL_MODIFIER_UPDATE",
      "17737": "SMSG_LEARNED_SPELL",
      "9188": "CMSG_MOVE_JUMP",
      "19775": "SMSG_SET_VEHICLE_REC_ID",
      "19783": "CMSG_GUILD_QUERY_RANKS",
      "9627": "SMSG_CAST_FAILED",
      "1465": "SMSG_CLEAR_TARGET",
      "10721": "CMSG_MOVE_FALL_LAND",
      "5792": "SMSG_SPELL_COOLDOWN_CLEAR",
      "27961": "SMSG_QUEST_GIVER_STATUS_MULTIPLE",
      "5360": "SMSG_EQUIPMENT_SET_LIST",
      "2308": "CMSG_MOVE_START_SWIM",
      "17863": "SMSG_COMBAT_EVENT_FAILED",
      "1367": "CMSG_TOGGLE_PVP",
      "3519": "SMSG_DISMOUNT",
      "3431": "CMSG_GUILD_REQUEST_PARTY_STATE",
      "17763": "CMSG_QUEST_GIVER_QUERY_QUEST_ALT",
      "11703": "SMSG_GOSSIP_POI_OR_CREATURE_LIST",
      "11747": "SMSG_ATTACK_STOP_ALT",
      "3407": "CMSG_QUEST_GIVER_ACCEPT_QUEST",
      "17681": "CMSG_QUEST_POI_QUERY_SINGLE",
      "9661": "SMSG_QUEST_GIVER_QUEST_FAILED_ALT",
      "19767": "SMSG_SPELL_UPDATE_CHAIN_TARGETS",
      "1335": "SMSG_PET_GUIDS_ALT",
      "3072": "SMSG_MOVE_SPLINE_SET_RUN_BACK_SPEED",
      "9121": "CMSG_MOVE_FORCE_RUN_BACK_SPEED_CHANGE_ACK",
      "7825": "SMSG_GUILD_EVENT_LOG_COUNT",
      "75": "CMSG_GUILD_BANK_QUERY_TAB",
      "25883": "CMSG_GUILD_PERMISSIONS_QUERY",
      "3355": "SMSG_QUEST_GIVER_QUEST_COMPLETE_ALT",
      "25969": "SMSG_GUILD_ROSTER",
      "SMSG_DB_REPLY": "SMSG_DB_REPLY",
      "SMSG_UPDATE_OBJECT": "SMSG_UPDATE_OBJECT",
      "25867": "SMSG_QUEST_UPDATE_COMPLETE",
      "17689": "SMSG_GUILD_BANK_MONEY_WITHDRAWN",
      "1365": "CMSG_QUEST_POI_QUERY_BULK",
      "11667": "SMSG_QUEST_GIVER_QUEST_DETAILS",
      "11523": "SMSG_QUEST_GIVER_QUEST_FAILED",
      "27951": "CMSG_QUEST_GIVER_HELLO_EMPTY",
      "9553": "CMSG_STAND_STATE_CHANGE",
      "8480": "CMSG_MOVE_START_BACKWARD",
      "17717": "CMSG_QUERY_QUEST_INFO",
      "1363": "CMSG_TRAINER_LIST",
      "3829": "SMSG_MOVE_SET_COLLISION_HEIGHT",
      "10528": "CMSG_MOVE_SET_COLLISION_HEIGHT_ACK",
      "3363": "SMSG_SPELL_DELAYED",
      "10561": "CMSG_MOVE_START_ASCEND",
      "28021": "SMSG_QUEST_GIVER_OFFER_REWARD",
      "2496": "CMSG_MOVE_STOP_ASCEND",
      "28133": "CMSG_QUERY_PLAYER_NAME",
      "3531": "SMSG_QUERY_PLAYER_NAME_RESPONSE",
      "7873": "SMSG_SPELL_COOLDOWN_EVENT",
      "9555": "SMSG_TALENT_UPDATE",
      "1024": "SMSG_MOVE_UPDATE_FLIGHT_SPEED",
      "26111": "SMSG_GAME_OBJECT_DESPAWN",
      "7744": "SMSG_MOVE_SET_FLIGHT_BACK_SPEED",
      "5872": "SMSG_MOVE_SET_SWIM_BACK_SPEED",
      "11201": "CMSG_MOVE_FORCE_FLIGHT_BACK_SPEED_CHANGE_ACK",
      "2404": "CMSG_MOVE_FORCE_SWIM_BACK_SPEED_CHANGE_ACK",
      "7204": "SMSG_AREA_TRIGGER_MESSAGE",
      "1505": "SMSG_UNIT_POWER_UPDATE_ALT",
      "25987": "SMSG_INITIAL_ACHIEVEMENTS",
      "27957": "CMSG_QUEST_GIVER_STATUS_QUERY",
      "18441": "CMSG_DB_QUERY_BULK",
      "2848": "CMSG_QUEST_POI_QUERY_V2",
      "5365": "SMSG_QUEST_COMPLETION_NPC_RESPONSE",
      "3347": "SMSG_PET_SPELLS_MESSAGE",
      "28131": "SMSG_GUILD_BANK_REMAINING_WITHDRAW_MONEY",
      "11761": "SMSG_CANCEL_COMBAT_ALT",
      "1220": "SMSG_REALM_ID_NOTIFY",
      "1333": "SMSG_SET_FLAT_SPELL_MODIFIER_ALT",
      "1584": "SMSG_SPLINE_MOVE_UNROOT",
      "11565": "SMSG_PET_TAME_FAILURE",
      "27993": "SMSG_QUEST_GIVER_QUEST_COMPLETE_EMPTY",
      "3700": "SMSG_MOVE_SPLINE_ENABLE_GRAVITY",
      "9028": "CMSG_MOVE_GRAVITY_ENABLE_ACK",
      "22528": "CMSG_READY_FOR_ACCOUNT_DATA_TIMES",
      "1729": "SMSG_MOVE_SET_CAN_FLY",
      "385": "CMSG_MOVE_SET_CAN_FLY_ACK",
      "865": "CMSG_MOVE_SET_RUN_MODE",
      "3200": "SMSG_SPELL_CHANNEL_UPDATE",
      "8640": "CMSG_MOVE_TIME_SKIPPED",
      "17809": "SMSG_QUEST_GIVER_STATUS_EMPTY",
      "25961": "SMSG_QUEST_GIVER_QUEST_LIST_MESSAGE",
      "2305": "CMSG_MOVE_STOP_SWIM",
      "19821": "SMSG_QUEST_GIVER_STATUS_SINGLE",
      "3581": "SMSG_TRAINER_LIST",
      "28057": "CMSG_GOSSIP_HELLO",
      "9525": "CMSG_USE_ITEM",
      "2129": "CMSG_TIME_SYNC_RESPONSE_V2",
      "7316": "SMSG_INITIAL_WORLD_STATES",
      "25911": "SMSG_AI_REACTION_V2",
      "28151": "SMSG_SPELL_COOLDOWN_LIST",
      "3391": "CMSG_QUERY_NPC_TEXT",
      "11605": "SMSG_QUERY_NPC_TEXT_RESPONSE",
      "7813": "SMSG_COMBAT_LOG_MULTIPLE_ACK",
      "17853": "SMSG_SET_FACTION_STANDING",
      "17723": "CMSG_REQUEST_INSPECT_ACHIEVEMENTS_V2",
      "11701": "CMSG_QUEST_LOG_SWAP_QUEST",
      "19875": "CMSG_LOOT_RELEASE_EMPTY",
      "3361": "CMSG_QUEST_GIVER_STATUS_QUERY_V2",,
    },
    "16057": {
      "SMSG_SPELL_GO": "SMSG_SPELL_GO",
      "SMSG_SPELL_START": "SMSG_SPELL_START",
      "SMSG_UPDATE_OBJECT": "SMSG_UPDATE_OBJECT",
      "SMSG_CHAT": "SMSG_CHAT",
      "SMSG_AURA_UPDATE": "SMSG_AURA_UPDATE",
      "SMSG_AURA_UPDATE_ALL": "SMSG_AURA_UPDATE_ALL",
      "2370": "SMSG_ON_MONSTER_MOVE",
      "2548": "SMSG_SPELL_NON_MELEE_DAMAGE_LOG",
      "2134": "SMSG_SPELL_HEAL_LOG",
      "3279": "SMSG_SPELL_ENERGIZE_LOG",
      "3134": "SMSG_POWER_UPDATE",
      "2317": "SMSG_ATTACKER_STATE_UPDATE",
      "2120": "SMSG_HIGHEST_THREAT_UPDATE",
      "2671": "SMSG_SPLINE_MOVE_UPDATE",
      "2235": "SMSG_CANCEL_COMBAT",
      "3354": "SMSG_THREAT_UPDATE",
      "3258": "SMSG_INITIAL_SETUP",
      "3458": "SMSG_UNIT_SPELLCAST_INTERRUPTED",
      "2321": "CMSG_CAST_SPELL",
      "2450": "SMSG_AI_REACTION",
      "2729": "SMSG_TIME_SYNC_REQUEST",
      "1833": "CMSG_TIME_SYNC_RESPONSE",
      "3740": "SMSG_CLIENT_CONTROL_UPDATE",
      "2642": "SMSG_AURA_POINTS_DEPLETED",
      "3504": "SMSG_ATTACK_START",
      "2192": "SMSG_SPELL_COOLDOWN",
      "2496": "SMSG_SPELL_DELAYED",
      "3520": "CMSG_KEEP_ALIVE",
      "2148": "SMSG_MOVE_SET_FACING",
      "3608": "SMSG_MOVE_UPDATE_TELEPORT",
      "3593": "SMSG_MOVE_SET_RUN_SPEED",
      "1404": "CMSG_MOVE_START_SWIM",
      "41": "CMSG_MOVE_STOP_STRAFE",
      "3186": "SMSG_ITEM_PUSH_RESULT",
      "2378": "SMSG_SPELL_UPDATE_CHAIN_TARGETS",
      "3515": "SMSG_ATTACK_STOP",
      "1102": "CMSG_SET_SELECTION",
      "2322": "SMSG_COMPRESSED_UPDATE_OBJECT",
      "2088": "SMSG_THREAT_CLEAR",
      "2716": "SMSG_UPDATE_WORLD_STATE",
      "2959": "SMSG_MOVE_SET_SWIM_SPEED",
      "1259": "CMSG_REQUEST_ACCOUNT_DATA",
      "1122": "SMSG_UPDATE_ACCOUNT_DATA_COMPLETE",
      "3752": "SMSG_COMPRESSED_DATA",
      "777": "CMSG_COMPRESSED_CLIENT_DATA",
      "3677": "SMSG_MOVE_SET_FLIGHT_SPEED",
      "4013": "SMSG_MOVE_SET_PITCH_RATE",
      "2576": "SMSG_MOVE_SET_TURN_RATE",
      "668": "CMSG_MOVE_START_ASCEND",
      "689": "CMSG_CANCEL_CAST",
      "380": "CMSG_MOVE_START_BACKWARD",
      "3188": "SMSG_SEND_KNOWN_SPELLS",
      "2119": "SMSG_WORLD_STATE_UI_TIMER_UPDATE",
      "3459": "SMSG_DISMOUNT",
      "1203": "CMSG_MOVE_START_STRAFE_RIGHT",
      "3646": "SMSG_MOVE_SPLINE_SET_WALK_SPEED",
      "2495": "SMSG_SPELL_INSTAKILL_LOG",
      "3475": "SMSG_UNIT_HEALTH_FREQUENT",
      "3796": "SMSG_MOVE_UPDATE_RUN_SPEED",
      "SMSG_GUILD_EVENT": "SMSG_GUILD_EVENT",
      "SMSG_QUERY_CREATURE_RESPONSE": "SMSG_QUERY_CREATURE_RESPONSE",
      "SMSG_QUERY_GUILD_INFO_RESPONSE": "SMSG_QUERY_GUILD_INFO_RESPONSE",
      "3648": "SMSG_MOVE_SPLINE_SET_RUN_BACK_SPEED",
      "692": "CMSG_MOVE_FORCE_RUN_BACK_SPEED_CHANGE_ACK",
      "2788": "SMSG_ALL_ACHIEVEMENT_DATA",
      "2122": "SMSG_HIGHEST_THREAT_UPDATE_ALT",
      "3044": "SMSG_GUILD_EVENT_ALT",
      "3716": "SMSG_PET_DISMISS_SOUND",
      "3627": "SMSG_CANCEL_COMBAT_ALT",
      "2688": "SMSG_SPLINE_MOVE_GRAVITY_ENABLE",
      "3437": "SMSG_GOSSIP_POI_OR_CREATURE_LIST",
      "3213": "CMSG_QUERY_CREATURE",
      "3512": "SMSG_QUERY_CREATURE_RESPONSE_ALT",
      "686": "CMSG_SET_ACTIONBAR_TOGGLES",
      "2895": "SMSG_SET_FLAT_SPELL_MODIFIER_ALT",
      "2597": "SMSG_ACTION_BUTTONS_UPDATE",
      "3940": "SMSG_MOVE_UPDATE_TELEPORT_ALT",
      "3127": "SMSG_AI_REACTION_ALT",
      "3519": "CMSG_QUERY_NPC_TEXT",
      "3158": "SMSG_QUERY_NPC_TEXT_RESPONSE",
      "2503": "SMSG_QUEST_GIVER_QUEST_DETAILS",
      "3387": "CMSG_QUERY_QUEST_INFO",
      "3232": "CMSG_QUERY_GAME_OBJECT",
      "2050": "SMSG_FACTION_STANDING_LIST",
      "2200": "SMSG_COMBAT_LOG_MULTIPLE_ACK",
      "626": "CMSG_STAND_STATE_CHANGE",
      "2374": "CMSG_QUERY_GUILD_INFO",
      "984": "CMSG_CHAT_ADDON_MESSAGE",
      "3413": "SMSG_WEATHER",
      "2517": "SMSG_CLEAR_COOLDOWN_ACK",
      "2537": "SMSG_ZONE_UNDER_ATTACK_OR_BG_MSG",
      "3814": "SMSG_INITIAL_SPELLS_ALT",
      "2677": "SMSG_SPLINE_MOVE_SET_FLIGHT_SPEED",
      "2329": "SMSG_INITIAL_FACTIONS",
      "SMSG_GUILD_ROSTER": "SMSG_GUILD_ROSTER",
      "SMSG_QUERY_GAME_OBJECT_RESPONSE": "SMSG_QUERY_GAME_OBJECT_RESPONSE",
      "SMSG_PHASE_SHIFT_CHANGE": "SMSG_PHASE_SHIFT_CHANGE",
      "178": "CMSG_QUERY_GAME_OBJECT_ALT",
      "3690": "SMSG_QUEST_GIVER_QUEST_COMPLETE",
      "3193": "SMSG_SPELL_HEAL_ABSORB_LOG",
      "3095": "SMSG_UNIT_POWER_FREQUENT",
      "3933": "SMSG_GUILD_RANKS",
      "546": "CMSG_GUILD_QUERY_RANKS",
      "622": "CMSG_GUILD_REQUEST_PARTY_STATE",
      "3125": "SMSG_MOVE_SPLINE_ROOT",
      "3180": "CMSG_TOGGLE_PVP",
      "2257": "SMSG_DESTROY_OBJECT",
      "3557": "SMSG_LOOT_RESPONSE",
      "3171": "SMSG_LOOT_RELEASE_RESPONSE",
      "2104": "CMSG_LOOT_UNIT",
      "2801": "SMSG_MOVE_UPDATE_KNOCK_BACK",
      "2878": "SMSG_GUILD_ROSTER_UPDATE",
      "2186": "SMSG_GAME_OBJECT_DESPAWN",
      "2130": "SMSG_COMBAT_LOG_ACK",
      "2942": "SMSG_INITIAL_ACHIEVEMENTS",
      "2083": "SMSG_SET_PROFICIENCY",
      "3090": "SMSG_SPELL_EXECUTE_LOG",
      "4008": "SMSG_CANCEL_AUTO_REPEAT_ALT",
      "3141": "SMSG_QUEST_GIVER_QUEST_LIST_MESSAGE",
      "3455": "CMSG_QUEST_GIVER_STATUS_QUERY",
      "3254": "SMSG_QUEST_GIVER_STATUS_MULTIPLE",
      "2221": "SMSG_SET_FORCED_REACTIONS",
      "853": "CMSG_SET_SELECTION_ALT",
      "3463": "CMSG_GOSSIP_HELLO",
      "3521": "SMSG_GOSSIP_MESSAGE_ALT",
      "2113": "SMSG_GOSSIP_COMPLETE",
      "2905": "SMSG_MOVE_SPLINE_SET_RUN_MODE",
      "2992": "SMSG_QUEST_UPDATE_COMPLETE",
      "3864": "SMSG_CLEAR_QUEST_COMPLETED_BIT",
      "SMSG_GOSSIP_MESSAGE": "SMSG_GOSSIP_MESSAGE",
      "SMSG_QUEST_COMPLETION_NPC_RESPONSE": "SMSG_QUEST_COMPLETION_NPC_RESPONSE",
      "1603": "CMSG_DB_QUERY_BULK",
      "2136": "SMSG_QUEST_GIVER_OFFER_REWARD_MESSAGE",
      "3291": "CMSG_MOVE_SPLINE_DONE",
      "3309": "SMSG_SET_VEHICLE_REC_ID",
      "2497": "SMSG_MOVE_SET_CAN_FLY",
      "2423": "SMSG_QUEST_POI_QUERY_RESPONSE_ALT",
      "2250": "SMSG_GUILD_MEMBER_DAILY_RESET",
      "2163": "SMSG_UPDATE_OBJECT_CREATE_ALT",
      "2176": "SMSG_AURA_UPDATE_ALT",
      "2220": "SMSG_CLEAR_TARGET_ACK",
      "2681": "SMSG_MOVE_TELEPORT",
      "1973": "CMSG_MOVE_TELEPORT_ACK",
      "3669": "SMSG_AREA_TRIGGER_MESSAGE",
      "3008": "SMSG_UNIT_SPELLCAST_SUCCEEDED_ALT",
      "222": "CMSG_CHAT_ADDON_MESSAGE_GUILD",
      "3395": "SMSG_QUEST_GIVER_REQUEST_ITEMS",
      "849": "CMSG_QUEST_GIVER_ACCEPT_QUEST",
      "2175": "CMSG_QUERY_QUEST_INFO_ALT",
      "3421": "SMSG_QUERY_QUEST_INFO_RESPONSE",
      "181": "CMSG_MOVE_HEARTBEAT_V2",
      "1789": "CMSG_QUEST_POI_QUERY",
      "3038": "SMSG_GUILD_MEMBER_RECIPES",
      "566": "CMSG_QUEST_GIVER_COMPLETE_QUEST",
      "3172": "SMSG_QUEST_GIVER_OFFER_REWARD_ALT",
      "3929": "SMSG_QUEST_GIVER_QUEST_FAILED",
      "2993": "SMSG_QUEST_GIVER_STATUS_ALT",
      "2385": "SMSG_AURA_POINTS_DEPLETED_V2",
      "2159": "CMSG_SET_FACTION_AT_WAR",
      "3372": "SMSG_PET_GUIDS",
      "3978": "SMSG_MOVE_SET_WALK_SPEED_ALT",
      "2557": "CMSG_USE_ITEM",
      "3406": "SMSG_QUEST_GIVER_QUEST_DETAILS_FULL",
      "2447": "SMSG_SPELL_COOLDOWN_EVENT",
      "3241": "SMSG_QUEST_GIVER_QUEST_COMPLETE_ALT",
      "3654": "SMSG_MOVE_SET_SWIM_BACK_SPEED",
      "277": "CMSG_MOVE_FORCE_SWIM_SPEED_CHANGE_ACK",
      "3937": "SMSG_SPLINE_MOVE_SET_RUN_BACK_SPEED",
      "115": "CMSG_MOVE_START_PITCH_UP",
      "2639": "SMSG_CALENDAR_SEND_CALENDAR",
      "2833": "SMSG_MOVE_UPDATE_COLLISION_HEIGHT",
      "19": "CMSG_MOVE_FORCE_FLIGHT_SPEED_CHANGE_ACK",
      "3114": "SMSG_PET_LEARNED_SPELLS",
      "1617": "CMSG_MOVE_FALL_RESET_ALT",
      "3235": "SMSG_QUEST_UPDATE_COMPLETE_ALT",
      "2140": "SMSG_QUEST_GIVER_OFFER_REWARD_FULL",
      "1725": "CMSG_MOVE_START_PITCH_DOWN",
      "3493": "SMSG_QUEST_UPDATE_ADD_CREDIT",
      "1098": "CMSG_REQUEST_INSPECT_ACHIEVEMENTS",
      "2225": "CMSG_QUEST_POI_QUERY_ALT",
      "2596": "SMSG_MOVE_SET_FLIGHT_BACK_SPEED",
      "2595": "SMSG_MOVE_SET_PITCH_RATE_ALT",
      "1573": "CMSG_MOVE_FORCE_SWIM_BACK_SPEED_CHANGE_ACK",
      "1776": "CMSG_MOVE_SET_PITCH_RATE_ACK",
      "3955": "SMSG_QUEST_UPDATE_FAILED",
      "3428": "SMSG_CLEAR_QUEST_COMPLETED_BITS",
      "2543": "SMSG_SPELL_FAILED_OTHER",
      "2313": "SMSG_UNIT_SPELLCAST_FAILED_ALT",
      "3488": "CMSG_QUEST_GIVER_CHOOSE_REWARD",
      "3524": "SMSG_QUEST_GIVER_QUEST_COMPLETE_NOTIFY",
      "2204": "CMSG_QUEST_LOG_REMOVE_QUEST",
      "2689": "SMSG_GUILD_EVENT_LOG_QUERY_RESULTS",
      "3832": "SMSG_CALENDAR_CLEAR_PENDING_ACTION",
      "3192": "CMSG_TRAINER_LIST",
      "2268": "CMSG_QUEST_GIVER_QUERY_QUEST",
      "2556": "CMSG_QUEST_GIVER_REQUEST_REWARD",
      "2968": "SMSG_QUEST_UPDATE_ADD_CREDIT_SIMPLE",
      "2075": "CMSG_GUILD_BANK_LOG_QUERY",
      "SMSG_QUEST_POI_QUERY_RESPONSE": "SMSG_QUEST_POI_QUERY_RESPONSE",
      "3110": "SMSG_QUERY_REALM_NAME_RESPONSE",
      "3540": "SMSG_GUILD_ACHIEVEMENT_DATA",
      "2804": "SMSG_QUEST_GIVER_QUEST_DETAILS_V2",
      "3704": "SMSG_GUILD_BANK_LIST_UPDATE",
      "3881": "SMSG_REALM_ID_NOTIFY",
      "2409": "SMSG_CANCEL_AUTO_REPEAT_V2",
      "3533": "CMSG_QUEST_GIVER_HELLO",
      "3069": "SMSG_QUEST_GIVER_STATUS",
      "2285": "SMSG_CLEAR_TARGET",
      "2734": "SMSG_MOVE_UPDATE",
      "2955": "SMSG_DB_REPLY",
      "2353": "SMSG_SPELL_PERIODIC_AURA_LOG",
      "209": "CMSG_TIME_SYNC_RESPONSE_ALT",
      "2933": "SMSG_BATTLE_PET_JOURNAL_LOCK",
      "2177": "CMSG_QUERY_PLAYER_NAME",
      "2190": "SMSG_QUERY_PLAYER_NAME_RESPONSE",
      "3919": "SMSG_MOVE_SPLINE_SET_RUN_SPEED",
      "4015": "SMSG_UPDATE_COMBO_POINTS",
      "345": "CMSG_MOVE_HEARTBEAT_ALT",
      "4010": "SMSG_AURA_POINTS_DEPLETED_ALT",
      "3086": "SMSG_UNIT_HEALTH_UPDATE",
      "2856": "SMSG_MOVE_UPDATE_FLIGHT_SPEED",
      "2097": "SMSG_SET_MAX_HEALTH",
      "1552": "CMSG_MOVE_TIME_SKIPPED",
      "3321": "SMSG_GUILD_MEMBER_UPDATE_NOTE",
      "3136": "CMSG_INSPECT",
      "2332": "SMSG_SPELL_COOLDOWN_CLEAR",
      "2462": "SMSG_SPELL_CHANNEL_UPDATE",
      "2732": "SMSG_PET_ACTION_FEEDBACK",
      "3227": "SMSG_CANCEL_AUTO_REPEAT",
      "2237": "SMSG_PLAY_SOUND",
      "1716": "CMSG_MOVE_STOP_SWIM",
      "2089": "SMSG_EMOTE",
      "2442": "SMSG_SET_PCT_SPELL_MODIFIER",
      "1584": "CMSG_MOVE_SET_RUN_MODE",
      "2646": "SMSG_MOVE_SPLINE_SET_SWIM_SPEED",
      "3850": "SMSG_MOVE_SET_COLLISION_HEIGHT",
      "2169": "SMSG_SPELL_BREAK_LOG",
      "2483": "SMSG_COMBAT_EVENT_FAILED",
      "2662": "SMSG_MOVE_SET_RUN_BACK_SPEED",
      "464": "CMSG_MOVE_FORCE_RUN_SPEED_CHANGE_ACK",
      "2328": "SMSG_QUEST_UPDATE_ADD_KILL",
      "304": "CMSG_MOVE_HEARTBEAT",
      "1008": "CMSG_MOVE_START_FORWARD",
      "1016": "CMSG_MOVE_STOP",
      "1060": "CMSG_MOVE_START_STRAFE_LEFT",
      "1109": "CMSG_MOVE_SET_FACING",
      "1245": "CMSG_MOVE_JUMP",
      "1273": "CMSG_MOVE_FALL_LAND",
      "1461": "CMSG_MOVE_START_TURN_LEFT",
      "1622": "CMSG_MOVE_STOP_TURN"
    },
    "16357": {
      "SMSG_PLAY_SPELL_VISUAL_KIT": "SMSG_PLAY_SPELL_VISUAL_KIT"
    }
  };

  window.WPP_AI_GUESS.getGuessedInfo = function (buildStr, opcodeStr) {
    const b = String(buildStr || "").trim();
    const op = String(opcodeStr || "").trim();
    const map = GUESSED_CATALOG[b];
    if (!map) return null;
    if (map[op]) return { isGuessed: true, guessedName: map[op] };
    const cleanNum = op.replace(/^OP_/i, "");
    if (map[cleanNum]) return { isGuessed: true, guessedName: map[cleanNum] };
    return null;
  };

})();
