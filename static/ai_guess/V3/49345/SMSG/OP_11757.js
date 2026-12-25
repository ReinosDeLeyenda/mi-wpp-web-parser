window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11757", {
  opcode: "OP_11757",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g || g.offset + 4 > bytes.length) return null;
    return {
      title: "SMSG_SPLINE_MOVE_SET_TURN_RATE [11757 / 0x2DED] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", g.formatted],
        ["Turn Rate", `${readF32(bytes, g.offset).toFixed(4)} rad/s`]
      ]
    };
  }
});