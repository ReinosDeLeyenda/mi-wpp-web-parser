window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3065", {
  opcode: "OP_3065",
  guessedName: "SMSG_DUMP_RIDE_TICKETS_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_DUMP_RIDE_TICKETS_RESPONSE [3065 / 0x0BF9] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_DUMP_RIDE_TICKETS_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
