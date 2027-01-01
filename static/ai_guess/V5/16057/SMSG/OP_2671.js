window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2671", {
  opcode: "OP_2671",
  guessedName: "SMSG_MOVE_UPDATE",
  parse(bytes) {
    return {
      title: "SMSG_MOVE_UPDATE [2671 / 0x0A6F] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_MOVE_UPDATE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
