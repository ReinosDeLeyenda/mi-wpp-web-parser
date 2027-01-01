window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_1315", {
  opcode: "OP_1315",
  guessedName: "SMSG_AUTH_CHALLENGE",
  parse(bytes) {
    return {
      title: "SMSG_AUTH_CHALLENGE [1315 / 0x0523] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_AUTH_CHALLENGE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
