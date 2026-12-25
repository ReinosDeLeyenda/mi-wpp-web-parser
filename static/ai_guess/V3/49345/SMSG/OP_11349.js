window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11349", {
  opcode: "OP_11349",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const g1 = readSmartGuid(bytes, 0);
    const g2 = g1 ? readSmartGuid(bytes, g1.offset) : null;
    return {
      title: "SMSG_ATTACK_START [11349 / 0x2C55] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["AttackerGUID", g1 ? g1.formatted : "Unknown"],
        ["VictimGUID", g2 ? g2.formatted : "Unknown"]
      ]
    };
  }
});