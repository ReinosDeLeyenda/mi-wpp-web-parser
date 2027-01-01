window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_865", {
  opcode: "OP_865",
  guessedName: "CMSG_COMMENTATOR_START_WARGAME",
  parse(bytes) {
    return {
      title: "CMSG_COMMENTATOR_START_WARGAME [865 / 0x0361] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_COMMENTATOR_START_WARGAME"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
