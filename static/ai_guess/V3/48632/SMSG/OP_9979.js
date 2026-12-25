window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9979", {
  opcode: "OP_9979",
  guessedName: "SMSG_SPELL_DISPEL_LOG",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const target = readGuid128(bytes, 0);
    const caster = target ? readGuid128(bytes, target.offset) : null;
    return {
      title: "SMSG_SPELL_DISPEL_LOG [9979 / 0x26FB] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target ? target.formatted : "Unknown"],
        ["Caster GUID", caster ? caster.formatted : "Unknown"]
      ]
    };
  }
});