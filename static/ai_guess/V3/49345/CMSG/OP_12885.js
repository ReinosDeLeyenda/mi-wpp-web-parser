window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12885", {
  opcode: "OP_12885",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g) return null;
    const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "CMSG_QUEST_GIVER_QUERY_QUEST [12885] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Object GUID (128-bit)", g.formatted],
        ["Extra Uint32 / Field", `${val} (0x${val.toString(16).toUpperCase()})`]
      ]
    };
  }
});