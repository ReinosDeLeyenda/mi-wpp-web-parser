window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11762", {
  opcode: "OP_11762",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readU32, readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g || g.offset + 8 > bytes.length) return null;
    return {
      title: "SMSG_SPLINE_MOVE_SET_SWIM_BACK_SPEED [11762 / 0x2DF2] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", g.formatted],
        ["Sequence / Speed", `Seq: ${readU32(bytes, g.offset)} | Speed: ${readF32(bytes, g.offset + 4).toFixed(4)} yd/s`]
      ]
    };
  }
});