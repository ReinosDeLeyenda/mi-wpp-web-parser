window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_208", {
  opcode: "OP_208",
  guessedName: "CMSG_ACCEPT_TRADE",
  parse(bytes) {
    return {
      title: "CMSG_ACCEPT_TRADE [208 / 0x00D0] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_ACCEPT_TRADE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
