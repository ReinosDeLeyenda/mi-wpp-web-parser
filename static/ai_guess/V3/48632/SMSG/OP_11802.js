window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11802", {
  opcode: "OP_11802",
  guessedName: "SMSG_SPLINE_MOVE_SET_RUN_SPEED",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_SPLINE_MOVE_SET_RUN_SPEED [11802 / 0x2E1A] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Run Speed", `${readF32(bytes, 10).toFixed(4)}`]]
    };
  }
});