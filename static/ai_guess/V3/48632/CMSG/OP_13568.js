window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13568", {
  opcode: "OP_13568",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0); if (!g) return null;
    const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "CMSG_REQUEST_INSPECT_ACHIEVEMENTS [13568] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID (128-bit)", g.formatted],
        ["Extra Value", `${val} (0x${val.toString(16).toUpperCase()})`]
      ]
    };
  }
});