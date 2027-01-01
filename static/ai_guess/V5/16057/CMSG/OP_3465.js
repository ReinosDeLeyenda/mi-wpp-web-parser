window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3465", {
  opcode: "OP_3465",
  guessedName: "CMSG_COMMENTATOR_GET_MAP_INFO",
  parse(bytes) {
    return {
      title: "CMSG_COMMENTATOR_GET_MAP_INFO [3465 / 0x0D89] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_COMMENTATOR_GET_MAP_INFO"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
