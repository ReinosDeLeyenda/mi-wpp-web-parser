window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_934", {
  opcode: "OP_934",
  guessedName: "CMSG_LF_GUILD_GET_RECRUITS",
  parse(bytes) {
    return {
      title: "CMSG_LF_GUILD_GET_RECRUITS [934 / 0x03A6] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_LF_GUILD_GET_RECRUITS"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
