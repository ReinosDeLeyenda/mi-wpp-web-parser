window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3616", {
  opcode: "OP_3616",
  guessedName: "SMSG_AUTH_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_AUTH_RESPONSE [3616 / 0x0E20] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_AUTH_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
