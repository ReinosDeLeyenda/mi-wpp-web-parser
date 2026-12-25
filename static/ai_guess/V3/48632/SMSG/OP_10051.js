window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10051", {
  opcode: "OP_10051",
  guessedName: "SMSG_SPELL_GO",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const caster = readGuid128(bytes, 0);
    const castGuid = caster ? readGuid128(bytes, caster.offset) : null;
    return {
      title: "SMSG_SPELL_GO [10051 / 0x2743] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Caster GUID", caster ? caster.formatted : "Unknown"],
        ["Cast GUID", castGuid ? castGuid.formatted : "Unknown"]
      ]
    };
  }
});