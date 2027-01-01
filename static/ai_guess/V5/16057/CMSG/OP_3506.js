window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3506", {
  opcode: "OP_3506",
  guessedName: "CMSG_COMMENTATOR_EXIT_INSTANCE",
  parse(bytes) {
    return {
      title: "CMSG_COMMENTATOR_EXIT_INSTANCE [3506 / 0x0DB2] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_COMMENTATOR_EXIT_INSTANCE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
