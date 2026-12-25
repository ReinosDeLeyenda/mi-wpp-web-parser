window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_SPELL_START", {
  opcode: "SMSG_SPELL_START",
  parse(bytes) {
    if (bytes.length < 23) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const caster = readPackedGuid(bytes, off); if (!caster) return null; off = caster.offset;
    const unit = readPackedGuid(bytes, off); if (!unit) return null; off = unit.offset;
    if (off + 21 > bytes.length) return null;

    const castCount = bytes[off++];
    const spellId = readU32(bytes, off); off += 4;
    const castFlags = readU32(bytes, off); off += 4;
    const time1 = readU32(bytes, off); off += 4;
    const time2 = readU32(bytes, off); off += 4;
    const targetFlags = readU32(bytes, off); off += 4;

    let targetStr = "0x0000000000000000 (Self)";
    if (targetFlags & 0x2) {
      const tg = readPackedGuid(bytes, off);
      if (!tg) return null;
      targetStr = tg.formatted;
      off = tg.offset;
    }

    const fields = [
      ["Caster GUID", caster.formatted],
      ["Caster Unit GUID", unit.formatted],
      ["Cast Count", `${castCount}`],
      ["Spell ID", `${spellId}`],
      ["Cast Flags", `0x${castFlags.toString(16).toUpperCase()} (${castFlags})`],
      ["Cast Time / Time2", `${time1} ms / ${time2}`],
      ["Target GUID", targetStr]
    ];

    if ((castFlags & 0x00000800) && off + 5 <= bytes.length) {
      const powerType = bytes[off++];
      const predictedPower = readU32(bytes, off); off += 4;
      fields.push(["Predicted Power (Flag 0x800)", `Type/Cooldown: ${powerType}, Value: ${predictedPower}`]);
    }

    if ((castFlags & 0x00000002) && (off + 4 <= bytes.length || off + 3 === bytes.length)) {
      const b3 = (off + 4 <= bytes.length) ? bytes[off + 3] : 0;
      const trajVal = ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (b3 << 24)) >>> 0;
      off = Math.min(bytes.length, off + 4);
      fields.push(["Trajectory Data (Flag 0x002 / HasTrajectory)", `${trajVal} (0x${trajVal.toString(16).toUpperCase().padStart(8, "0")})`]);
    }

    if ((castFlags & 0x00000100) && (off + 4 <= bytes.length || off + 3 === bytes.length)) {
      const b3 = (off + 4 <= bytes.length) ? bytes[off + 3] : 0;
      const extraU32 = ((bytes[off]) | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (b3 << 24)) >>> 0;
      off = Math.min(bytes.length, off + 4);
      fields.push(["Extra Uint32 (Flag 0x100 / Unknown7)", `${extraU32} (0x${extraU32.toString(16).toUpperCase().padStart(8, "0")})`]);
    }

    const rem = bytes.length - off;
    if (rem > 0 && rem <= 16) {
      const tailHex = Array.from(bytes.slice(off)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      fields.push([`Unparsed Trailing Bytes (${rem}B)`, tailHex]);
      off = bytes.length;
    }

    if (off !== bytes.length) return null;
    return {
      title: "SMSG_SPELL_START (V5 / Build 16057)",
      consumed: `${off} / ${bytes.length} bytes`,
      fields
    };
  }
});
