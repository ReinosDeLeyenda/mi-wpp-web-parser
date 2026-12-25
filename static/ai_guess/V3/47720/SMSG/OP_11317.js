window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_11317", {
  opcode: "OP_11317",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    const tailU32 = bytes.length >= 4 ? readU32(bytes, bytes.length - 4) : 0;
    return {
      title: "SMSG_CLEAR_TARGET / UNIT_EVENT [11317 / 0x2C35] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Primary GUID (128-bit)", g ? g.formatted : "None"], ["Trailing Value (Uint32)", `${tailU32} (0x${tailU32.toString(16).toUpperCase().padStart(8, "0")})`]]
    };
  }
});