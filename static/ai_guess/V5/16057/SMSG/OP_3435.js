window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3435", {
  opcode: "OP_3435",
  guessedName: "SMSG_QUERY_GUILD_INFO_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_QUERY_GUILD_INFO_RESPONSE [3435 / 0x0D6B] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUERY_GUILD_INFO_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
