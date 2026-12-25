window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10077", {
  opcode: "OP_10077",
  guessedName: "SMSG_SPELL_PERIODIC_AURA_LOG",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const target = readGuid128(bytes, 0);
    const caster = target ? readGuid128(bytes, target.offset) : null;
    const spellId = caster && caster.offset + 4 <= bytes.length ? readU32(bytes, caster.offset) : 0;
    return {
      title: "SMSG_SPELL_PERIODIC_AURA_LOG [10077 / 0x275D] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Spell ID", `${spellId}`]
      ]
    };
  }
});