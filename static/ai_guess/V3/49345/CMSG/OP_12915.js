window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12915", {
  opcode: "OP_12915",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const questId = readU32(bytes, 0);
    return {
      title: "CMSG_QUERY_QUEST_INFO [12915 / 0x3273] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Quest ID", `${questId}`]]
    };
  }
});