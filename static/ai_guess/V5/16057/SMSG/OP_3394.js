window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3394", {
  opcode: "OP_3394",
  guessedName: "SMSG_SPELL_GO",
  parse(bytes) {
    return {
      title: "SMSG_SPELL_GO [3394 / 0x0D42] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_SPELL_GO"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
