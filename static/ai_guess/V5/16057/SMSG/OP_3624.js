window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3624", {
  opcode: "OP_3624",
  guessedName: "SMSG_ENUM_CHARACTERS_RESULT",
  parse(bytes) {
    return {
      title: "SMSG_ENUM_CHARACTERS_RESULT [3624 / 0x0E28] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_ENUM_CHARACTERS_RESULT"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
