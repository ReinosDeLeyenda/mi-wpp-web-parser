window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10071", {
  opcode: "OP_10071",
  guessedName: "SMSG_SPELL_EXECUTE_LOG",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const caster = readGuid128(bytes, 0);
    const spellId = caster && caster.offset + 4 <= bytes.length ? readU32(bytes, caster.offset) : 0;
    return {
      title: "SMSG_SPELL_EXECUTE_LOG [10071 / 0x2757] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Caster GUID", caster ? caster.formatted : "Unknown"], ["Spell ID", `${spellId}`]]
    };
  }
});