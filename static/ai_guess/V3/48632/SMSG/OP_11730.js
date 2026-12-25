window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11730", {
  opcode: "OP_11730",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_MOVE_TIME_SKIPPED [11730 / 0x2DD2] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Time Skipped (ms)", `${bytes.length >= 4 ? readU32(bytes, 0) : 0}`]]
    };
  }
});