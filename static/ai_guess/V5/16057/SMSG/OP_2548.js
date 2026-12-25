window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2548", {
  opcode: "OP_2548",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readU32, readI32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    let off = 0;
    const target = readPackedGuid(bytes, off); if (!target) return null; off = target.offset;
    const attacker = readPackedGuid(bytes, off); if (!attacker) return null; off = attacker.offset;
    if (off + 13 > bytes.length) return null;
    const spellId = readU32(bytes, off); off += 4;
    const damage = readU32(bytes, off); off += 4;
    const overkill = readI32(bytes, off); off += 4;
    const schoolMask = bytes[off++];
    const absorbed = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG [2548 / 0x09F4] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted],
        ["Attacker GUID", attacker.formatted],
        ["Spell ID", `${spellId}`],
        ["Damage / Overkill", `${damage} (Overkill: ${overkill})`],
        ["School Mask / Absorbed", `0x${schoolMask.toString(16).toUpperCase()} (${schoolMask}) | Absorbed: ${absorbed}`]
      ]
    };
  }
});