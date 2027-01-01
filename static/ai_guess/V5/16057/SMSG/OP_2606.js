window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2606", {
  opcode: "OP_2606",
  guessedName: "SMSG_QUEST_COMPLETION_NPC_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_QUEST_COMPLETION_NPC_RESPONSE [2606 / 0x0A2E] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUEST_COMPLETION_NPC_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
