window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_98", {
  opcode: "OP_98",
  guessedName: "CMSG_GUILD_DISBAND",
  parse(bytes) {
    return {
      title: "CMSG_GUILD_DISBAND [98 / 0x0062] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_GUILD_DISBAND"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
