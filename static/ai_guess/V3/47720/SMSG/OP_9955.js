window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_9955", {
  opcode: "OP_9955",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    let off = 12;
    const caster = readPackedGuid128(bytes, off); if (!caster) return null; off = caster.offset;
    const flags = off + 4 <= bytes.length ? readU32(bytes, off) : 0; off += 4;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_NON_MELEE_DAMAGE_LOG [9955 / 0x26E3] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Caster / Target GUID", caster.formatted], ["Spell ID", `${spellId}`], ["Log Flags", `0x${flags.toString(16).toUpperCase()} (${flags})`]]
    };
  }
});