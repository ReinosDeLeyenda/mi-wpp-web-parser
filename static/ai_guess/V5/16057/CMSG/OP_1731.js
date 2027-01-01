window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1731", {
  opcode: "OP_1731",
  guessedName: "CMSG_GUILD_EVENT_LOG_QUERY",
  parse(bytes) {
    return {
      title: "CMSG_GUILD_EVENT_LOG_QUERY [1731 / 0x06C3] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_GUILD_EVENT_LOG_QUERY"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
