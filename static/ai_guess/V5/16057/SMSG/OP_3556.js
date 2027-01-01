window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3556", {
  opcode: "OP_3556",
  guessedName: "SMSG_GOSSIP_MESSAGE",
  parse(bytes) {
    return {
      title: "SMSG_GOSSIP_MESSAGE [3556 / 0x0DE4] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_GOSSIP_MESSAGE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
