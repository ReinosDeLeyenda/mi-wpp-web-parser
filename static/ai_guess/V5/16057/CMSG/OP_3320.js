window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3320", {
  opcode: "OP_3320",
  guessedName: "CMSG_QUERY_GAME_OBJECT",
  parse(bytes) {
    return {
      title: "CMSG_QUERY_GAME_OBJECT [3320 / 0x0CF8] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_QUERY_GAME_OBJECT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
