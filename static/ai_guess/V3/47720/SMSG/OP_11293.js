window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_11293", {
  opcode: "OP_11293",
  parse(bytes) {
    if (bytes.length < 22) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readPackedGuid128(bytes, 0); if (!caster) return null;
    const unit = readPackedGuid128(bytes, caster.offset); if (!unit) return null;
    const off = unit.offset;
    const spellId = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_SPELL_START [11293 / 0x2C1D] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Caster GUID", caster.formatted], ["Caster Unit GUID", unit.formatted], ["Spell ID", `${spellId}`]]
    };
  }
});