window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_796", {
  opcode: "OP_796",
  guessedName: "CMSG_LEARN_TALENTS",
  parse(bytes) {
    return {
      title: "CMSG_LEARN_TALENTS [796 / 0x031C] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_LEARN_TALENTS"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
