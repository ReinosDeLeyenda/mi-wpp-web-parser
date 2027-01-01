window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3361", {
  opcode: "OP_3361",
  guessedName: "SMSG_QUERY_GAME_OBJECT_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_QUERY_GAME_OBJECT_RESPONSE [3361 / 0x0D21] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUERY_GAME_OBJECT_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
