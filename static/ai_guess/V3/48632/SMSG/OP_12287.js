window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_12287", {
  opcode: "OP_12287",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0); if (!g) return null;
    const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "SMSG_DESTROY_OBJECT / OUT_OF_RANGE [12287] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID (128-bit)", g.formatted],
        ["Extra Value", `${val} (0x${val.toString(16).toUpperCase()})`]
      ]
    };
  }
});