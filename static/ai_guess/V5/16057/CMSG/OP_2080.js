window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2080", {
  opcode: "OP_2080",
  guessedName: "CMSG_REALM_SPLIT",
  parse(bytes) {
    return {
      title: "CMSG_REALM_SPLIT [2080 / 0x0820] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_REALM_SPLIT"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
