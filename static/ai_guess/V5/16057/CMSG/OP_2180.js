window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2180", {
  opcode: "OP_2180",
  guessedName: "CMSG_QUERY_CREATURE",
  parse(bytes) {
    return {
      title: "CMSG_QUERY_CREATURE [2180 / 0x0884] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_QUERY_CREATURE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
