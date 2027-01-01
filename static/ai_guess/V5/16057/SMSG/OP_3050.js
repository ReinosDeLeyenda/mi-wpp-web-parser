window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3050", {
  opcode: "OP_3050",
  guessedName: "SMSG_GUILD_ROSTER",
  parse(bytes) {
    return {
      title: "SMSG_GUILD_ROSTER [3050 / 0x0BEA] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_GUILD_ROSTER"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
