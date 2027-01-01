window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2276", {
  opcode: "OP_2276",
  guessedName: "SMSG_GUILD_EVENT",
  parse(bytes) {
    return {
      title: "SMSG_GUILD_EVENT [2276 / 0x08E4] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_GUILD_EVENT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
