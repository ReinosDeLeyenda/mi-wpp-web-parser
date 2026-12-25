window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10076", {
  opcode: "OP_10076",
  guessedName: "SMSG_SPELL_HEAL_LOG",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const target = readGuid128(bytes, 0);
    const caster = target ? readGuid128(bytes, target.offset) : null;
    return {
      title: "SMSG_SPELL_HEAL_LOG [10076 / 0x275C] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"]
      ]
    };
  }
});