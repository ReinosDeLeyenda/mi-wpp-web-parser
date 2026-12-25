window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11284", {
  opcode: "OP_11284",
  guessedName: "SMSG_QUERY_CREATURE_RESPONSE",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    const entry = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "SMSG_QUERY_CREATURE_RESPONSE [11284 / 0x2C14] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature GUID", g ? g.formatted : "Unknown"],
        ["Creature Entry", `${entry}`]
      ]
    };
  }
});