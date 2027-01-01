window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2942", {
  opcode: "OP_2942",
  guessedName: "SMSG_GUILD_KNOWN_RECIPES",
  parse(bytes) {
    return {
      title: "SMSG_GUILD_KNOWN_RECIPES [2942 / 0x0B7E] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_GUILD_KNOWN_RECIPES"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
