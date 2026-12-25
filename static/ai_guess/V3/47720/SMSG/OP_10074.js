window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_10074", {
  opcode: "OP_10074",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    const tailU32 = bytes.length >= 4 ? readU32(bytes, bytes.length - 4) : 0;
    return {
      title: "SMSG_REALM_QUERY_RESPONSE [10074 / 0x275A] (V3 / Build 47720)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Primary GUID (128-bit)", g ? g.formatted : "None"], ["Trailing Value (Uint32)", `${tailU32} (0x${tailU32.toString(16).toUpperCase().padStart(8, "0")})`]]
    };
  }
});