window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3546", {
  opcode: "OP_3546",
  guessedName: "SMSG_AURA_UPDATE_ALL",
  parse(bytes) {
    return {
      title: "SMSG_AURA_UPDATE_ALL [3546 / 0x0DDA] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_AURA_UPDATE_ALL"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
