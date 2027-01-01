window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2086", {
  opcode: "OP_2086",
  guessedName: "SMSG_MULTIPLE_PACKETS",
  parse(bytes) {
    return {
      title: "SMSG_MULTIPLE_PACKETS [2086 / 0x0826] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_MULTIPLE_PACKETS"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
