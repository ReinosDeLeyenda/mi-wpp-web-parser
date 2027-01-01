window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2295", {
  opcode: "OP_2295",
  guessedName: "SMSG_UPDATE_OBJECT",
  parse(bytes) {
    return {
      title: "SMSG_UPDATE_OBJECT [2295 / 0x08F7] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_UPDATE_OBJECT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
