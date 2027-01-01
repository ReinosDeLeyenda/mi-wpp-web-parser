window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2659", {
  opcode: "OP_2659",
  guessedName: "SMSG_DISPLAY_GAME_ERROR",
  parse(bytes) {
    return {
      title: "SMSG_DISPLAY_GAME_ERROR [2659 / 0x0A63] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_DISPLAY_GAME_ERROR"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
