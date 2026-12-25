window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13615", {
  opcode: "OP_13615",
  guessedName: "CMSG_SET_SELECTION",
  parse(bytes) {
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g) return null;
    const fields = [["GUID (128-bit)", g.formatted]];
    if (g.offset + 4 <= bytes.length) {
      const seq = readU32(bytes, g.offset);
      fields.push(["Sequence / Value (Uint32)", `${seq} (0x${seq.toString(16).toUpperCase()})`]);
    }
    return {
      title: "CMSG_SET_SELECTION [13615] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});
