window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3877", {
  opcode: "OP_3877",
  guessedName: "SMSG_CATEGORY_COOLDOWN",
  parse(bytes) {
    return {
      title: "SMSG_CATEGORY_COOLDOWN [3877 / 0x0F25] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_CATEGORY_COOLDOWN"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
