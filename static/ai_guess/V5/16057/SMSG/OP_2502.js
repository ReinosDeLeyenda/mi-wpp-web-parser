window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2502", {
  opcode: "OP_2502",
  guessedName: "SMSG_ADDON_INFO",
  parse(bytes) {
    return {
      title: "SMSG_ADDON_INFO [2502 / 0x09C6] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_ADDON_INFO"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
