window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2300", {
  opcode: "OP_2300",
  guessedName: "SMSG_SPELL_START",
  parse(bytes) {
    return {
      title: "SMSG_SPELL_START [2300 / 0x08FC] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_SPELL_START"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
