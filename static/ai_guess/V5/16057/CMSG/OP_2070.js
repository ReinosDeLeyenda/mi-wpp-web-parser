window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2070", {
  opcode: "OP_2070",
  guessedName: "CMSG_INSTANCE_LOCK_WARNING_RESPONSE",
  parse(bytes) {
    return {
      title: "CMSG_INSTANCE_LOCK_WARNING_RESPONSE [2070 / 0x0816] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_INSTANCE_LOCK_WARNING_RESPONSE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
