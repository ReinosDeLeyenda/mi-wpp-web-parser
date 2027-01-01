window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3599", {
  opcode: "OP_3599",
  guessedName: "SMSG_NOTIFICATION",
  parse(bytes) {
    return {
      title: "SMSG_NOTIFICATION [3599 / 0x0E0F] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_NOTIFICATION"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
