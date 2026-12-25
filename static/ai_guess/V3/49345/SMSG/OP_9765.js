window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9765", {
  opcode: "OP_9765",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readPackedGuid128(bytes, 0);
    if (!caster || caster.offset + 14 > bytes.length) return null;
    const spellId = readU32(bytes, caster.offset + 10);
    return {
      title: "SMSG_SPELL_CAST [9765 / 0x2625] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Caster GUID", caster.formatted], ["Spell / Cast ID", `${spellId}`]]
    };
  }
});
