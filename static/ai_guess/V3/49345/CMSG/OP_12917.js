window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12917", {
  opcode: "OP_12917",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const textId = readU32(bytes, 0);
    const guid = readGuid128(bytes, 4);
    return {
      title: "CMSG_QUERY_NPC_TEXT [12917 / 0x3275] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["NPC Text ID", `${textId} (0x${textId.toString(16).toUpperCase()})`],
        ["NPC GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});