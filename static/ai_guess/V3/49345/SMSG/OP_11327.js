window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11327", {
  opcode: "OP_11327",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g || g.offset + 4 > bytes.length) return null;
    const val = readU32(bytes, g.offset);
    return {
      title: "SMSG_POWER_OR_STAT_11327 (0x2C3F) (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["GUID", g.formatted], ["Amount / Value", `${val}`]]
    };
  }
});
