window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9777", {
  opcode: "OP_9777",
  guessedName: "SMSG_SPELL_COOLDOWN",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readGuid128(bytes, 2);
    const g2 = g1 ? readGuid128(bytes, g1.offset) : null;
    return {
      title: "SMSG_SPELL_COOLDOWN [9777 / 0x2631] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Cast GUID", g1 ? g1.formatted : "Unknown"],
        ["Caster GUID", g2 ? g2.formatted : "Unknown"]
      ]
    };
  }
});