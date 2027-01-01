window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2219", {
  opcode: "OP_2219",
  guessedName: "SMSG_AURA_UPDATE",
  parse(bytes) {
    return {
      title: "SMSG_AURA_UPDATE [2219 / 0x08AB] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_AURA_UPDATE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
