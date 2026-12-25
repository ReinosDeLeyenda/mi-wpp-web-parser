window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3136", {
  opcode: "OP_3136",
  guessedName: "CMSG_CREATURE_QUERY",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const entry = readU32(bytes, 0);
    const guid = readPackedGuid(bytes, 4);
    return {
      title: "CMSG_CREATURE_QUERY [3136 / 0x0C40] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Creature Entry", `${entry}`],
        ["Target GUID", guid ? guid.formatted : "None"]
      ]
    };
  }
});