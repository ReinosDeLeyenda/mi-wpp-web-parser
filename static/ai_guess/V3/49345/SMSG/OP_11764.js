window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11764", {
  opcode: "OP_11764",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readU32, readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g || g.offset + 8 > bytes.length) return null;
    const seq = readU32(bytes, g.offset);
    const speed = readF32(bytes, g.offset + 4).toFixed(4);
    return {
      title: "SMSG_SPLINE_MOVE_SET_FLIGHT_SPEED [11764 / 0x2DF4] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", g.formatted],
        ["Sequence / Speed", `Seq: ${seq} | Speed: ${speed} yd/s`]
      ]
    };
  }
});