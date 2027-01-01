window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3725", {
  opcode: "OP_3725",
  guessedName: "SMSG_SERVER_PERF",
  parse(bytes) {
    return {
      title: "SMSG_SERVER_PERF [3725 / 0x0E8D] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_SERVER_PERF"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
