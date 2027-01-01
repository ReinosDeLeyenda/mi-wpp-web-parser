window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3373", {
  opcode: "OP_3373",
  guessedName: "CMSG_GRANT_LEVEL",
  parse(bytes) {
    return {
      title: "CMSG_GRANT_LEVEL [3373 / 0x0D2D] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_GRANT_LEVEL"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
