window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2707", {
  opcode: "OP_2707",
  guessedName: "SMSG_PHASE_SHIFT_CHANGE",
  parse(bytes) {
    return {
      title: "SMSG_PHASE_SHIFT_CHANGE [2707 / 0x0A93] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_PHASE_SHIFT_CHANGE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
