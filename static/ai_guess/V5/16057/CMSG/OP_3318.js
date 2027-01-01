window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3318", {
  opcode: "OP_3318",
  guessedName: "CMSG_STOP_DANCE",
  parse(bytes) {
    return {
      title: "CMSG_STOP_DANCE [3318 / 0x0CF6] (V5 / Build 16057 - RE UNIQUE_STRING)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_STOP_DANCE"], ["Source", "RE (UNIQUE_STRING)"]]
    };
  }
});
