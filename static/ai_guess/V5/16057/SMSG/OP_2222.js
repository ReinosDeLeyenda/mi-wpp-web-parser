window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2222", {
  opcode: "OP_2222",
  guessedName: "SMSG_TUTORIAL_FLAGS",
  parse(bytes) {
    return {
      title: "SMSG_TUTORIAL_FLAGS [2222 / 0x08AE] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_TUTORIAL_FLAGS"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
