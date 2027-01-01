window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3436", {
  opcode: "OP_3436",
  guessedName: "SMSG_QUERY_CREATURE_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_QUERY_CREATURE_RESPONSE [3436 / 0x0D6C] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUERY_CREATURE_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
