window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2386", {
  opcode: "OP_2386",
  guessedName: "SMSG_MOTD",
  parse(bytes) {
    return {
      title: "SMSG_MOTD [2386 / 0x0952] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_MOTD"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
