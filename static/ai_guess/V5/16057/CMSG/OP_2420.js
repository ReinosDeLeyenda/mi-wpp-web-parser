window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2420", {
  opcode: "OP_2420",
  guessedName: "CMSG_SELF_RES",
  parse(bytes) {
    return {
      title: "CMSG_SELF_RES [2420 / 0x0974] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_SELF_RES"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
