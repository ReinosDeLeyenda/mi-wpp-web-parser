window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10907", {
  opcode: "OP_10907",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g) return null;
    const val1 = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "SMSG_OBJECT_PACKET [10907] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Primary GUID (128-bit)", g.formatted],
        ["First Uint32 Field", `${val1} (0x${val1.toString(16).toUpperCase()})`]
      ]
    };
  }
});