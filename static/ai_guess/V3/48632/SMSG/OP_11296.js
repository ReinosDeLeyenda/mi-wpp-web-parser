window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11296", {
  opcode: "OP_11296",
  guessedName: "SMSG_AURA_UPDATE_ALL",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    const caster = unit ? readGuid128(bytes, unit.offset) : null;
    const spellId = caster && caster.offset + 4 <= bytes.length ? readU32(bytes, caster.offset) : 0;
    return {
      title: "SMSG_AURA_UPDATE_ALL [11296 / 0x2C20] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", unit ? unit.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Spell ID", `${spellId}`]
      ]
    };
  }
});