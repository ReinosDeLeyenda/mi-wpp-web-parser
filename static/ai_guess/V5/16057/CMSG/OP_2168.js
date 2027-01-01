window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2168", {
  opcode: "OP_2168",
  guessedName: "CMSG_PLAY_DANCE",
  parse(bytes) {
    return {
      title: "CMSG_PLAY_DANCE [2168 / 0x0878] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_PLAY_DANCE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
