window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1928", {
  opcode: "OP_1928",
  guessedName: "CMSG_CHAT_CHANNEL_UNBAN",
  parse(bytes) {
    return {
      title: "CMSG_CHAT_CHANNEL_UNBAN [1928 / 0x0788] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_CHAT_CHANNEL_UNBAN"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
