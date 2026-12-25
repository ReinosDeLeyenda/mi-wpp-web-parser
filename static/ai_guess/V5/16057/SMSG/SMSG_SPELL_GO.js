window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_SPELL_GO", {
  opcode: "SMSG_SPELL_GO",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readU32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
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
    const hits = new Array();
    for (let i = 0; i < hitCount; i++) {
      const hg = readFullGuid(bytes, off);
      if (!hg) return null;
      hits.push(hg.formatted);
      off = hg.offset;
    }

    if (off >= bytes.length) return null;
    const missCount = bytes[off++];
    const misses = new Array();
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
    if (misses.length) fields.push(["Miss GUIDs", misses.join(" | ")]);
    fields.push(["Target GUID", targetStr]);

    if ((castFlags & 0x00000800) && off + 5 <= bytes.length) {
      const powerType = bytes[off++];
      const predictedPower = readU32(bytes, off); off += 4;
      fields.push(["Predicted Power (Flag 0x800)", `Type/Cooldown: ${powerType}, Value: ${predictedPower}`]);
    }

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
      title: "SMSG_SPELL_GO (V5 / Build 16057)",
      consumed: `${off} / ${bytes.length} bytes`,
      fields
    };
  }
});
