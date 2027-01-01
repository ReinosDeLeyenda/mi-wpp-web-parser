window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3231", {
  opcode: "OP_3231",
  guessedName: "SMSG_CHAT",
  parse(bytes) {
    return {
      title: "SMSG_CHAT [3231 / 0x0C9F] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_CHAT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
