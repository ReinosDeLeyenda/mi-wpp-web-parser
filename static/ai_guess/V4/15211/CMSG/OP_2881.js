window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2881", {
  opcode: "OP_2881",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const entry = readU32(bytes, 0);
    const guid = readPackedGuid(bytes, 4);
    return {
      title: "CMSG_CREATURE_QUERY [2881 / 0x0B41] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Entry ID", `${entry}`],
        ["Creature GUID", guid ? guid.formatted : "None"]
      ]
    };
  }
});