function parseAuraPacket16057(bytes, titleLabel) {
  if (bytes.length < 7) return null;
  const { readU32, readI32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  let off = 0;
  const target = readPackedGuid(bytes, off);
  if (!target) return null;
  off = target.offset;

  const fields = [["Target GUID", target.formatted]];
  let idx = 0;

  while (off + 5 <= bytes.length) {
    const slot = bytes[off++];
    const spellId = readU32(bytes, off); off += 4;
    if (spellId === 0) {
      fields.push([`[${idx}] Slot ${slot}`, "Aura Removed (Spell ID: 0)"]);
      idx++;
      continue;
    }
    if (off + 7 > bytes.length) break;
    const flags = bytes[off++];
    const effectMask = readU32(bytes, off); off += 4;
    const level = bytes[off++];
    const charges = bytes[off++];

    let casterStr = "Self";
    if (!(flags & 0x20) && off < bytes.length) {
      const cg = readPackedGuid(bytes, off);
      if (cg) { casterStr = cg.formatted; off = cg.offset; }
    }

    let durStr = "Permanent";
    if ((flags & 0x10) && off + 8 <= bytes.length) {
      const maxDur = readI32(bytes, off); off += 4;
      const dur = readI32(bytes, off); off += 4;
      durStr = `${dur} / ${maxDur} ms`;
    }

    fields.push([
      `[${idx}] Slot ${slot} — Spell ${spellId}`,
      `Flags: 0x${flags.toString(16).toUpperCase()} | Lvl: ${level} | Charges: ${charges} | Caster: ${casterStr} | Duration: ${durStr}`
    ]);
    idx++;
  }

  return {
    title: `${titleLabel} (V5 / Build 16057)`,
    consumed: `${off} / ${bytes.length} bytes`,
    fields
  };
}

window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_AURA_UPDATE_ALL", {
  opcode: "SMSG_AURA_UPDATE_ALL",
  parse(bytes) { return parseAuraPacket16057(bytes, "SMSG_AURA_UPDATE_ALL [0x0DDA]"); }
});
