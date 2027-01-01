window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_520", {
  opcode: "OP_520",
  guessedName: "CMSG_PET_ACTION",
  parse(bytes) {
    return {
      title: "CMSG_PET_ACTION [520 / 0x0208] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_PET_ACTION"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
