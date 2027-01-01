window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2955", {
  opcode: "OP_2955",
  guessedName: "SMSG_DB_REPLY",
  parse(bytes) {
    return {
      title: "SMSG_DB_REPLY [2955 / 0x0B8B] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_DB_REPLY"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
