window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3168", {
  opcode: "OP_3168",
  guessedName: "CMSG_COMMENTATOR_ENTER_INSTANCE",
  parse(bytes) {
    return {
      title: "CMSG_COMMENTATOR_ENTER_INSTANCE [3168 / 0x0C60] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_COMMENTATOR_ENTER_INSTANCE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
