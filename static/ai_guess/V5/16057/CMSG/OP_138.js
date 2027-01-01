window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_138", {
  opcode: "OP_138",
  guessedName: "CMSG_AUTH_SESSION",
  parse(bytes) {
    return {
      title: "CMSG_AUTH_SESSION [138 / 0x008A] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_AUTH_SESSION"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
