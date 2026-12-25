window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12913", {
  opcode: "OP_12913",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const goId = readU32(bytes, 0);
    const guid = readGuid128(bytes, 4);
    return {
      title: "CMSG_QUERY_GAME_OBJECT [12913 / 0x3271] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["GameObject Entry ID", `${goId}`],
        ["Creator / Target GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});