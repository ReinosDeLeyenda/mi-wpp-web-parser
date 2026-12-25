window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14194", {
  opcode: "OP_14194",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const first = readSmartGuid(bytes, 4);
    return {
      title: "CMSG_QUERY_PLAYER_NAMES [14194 / 0x3772] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Player Count", `${readU32(bytes, 0)}`],
        ["First PlayerGUID", first ? first.formatted : "Unknown"]
      ]
    };
  }
});