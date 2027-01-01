window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2390", {
  opcode: "OP_2390",
  guessedName: "SMSG_CACHE_VERSION",
  parse(bytes) {
    return {
      title: "SMSG_CACHE_VERSION [2390 / 0x0956] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_CACHE_VERSION"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
