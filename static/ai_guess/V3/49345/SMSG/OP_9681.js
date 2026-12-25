window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9681", {
  opcode: "OP_9681",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g || g.offset + 4 > bytes.length) return null;
    const valF = readF32(bytes, g.offset).toFixed(4);
    return {
      title: "SMSG_UPDATE_SPEED_SCALE_9681 (0x25D1) (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", g.formatted], ["Speed / Scale (Float32)", `${valF}`]]
    };
  }
});
