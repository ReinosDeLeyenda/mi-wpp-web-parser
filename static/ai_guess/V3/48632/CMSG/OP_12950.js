window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12950", {
  opcode: "OP_12950",
  guessedName: "CMSG_QUERY_CREATURE",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    const entry = readU32(bytes, bytes.length - 4);
    return {
      title: "CMSG_QUERY_CREATURE [12950 / 0x3296] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature GUID", g ? g.formatted : "Unknown"],
        ["Creature Entry", `${entry}`]
      ]
    };
  }
});