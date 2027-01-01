window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2384", {
  opcode: "OP_2384",
  guessedName: "SMSG_QUEST_POI_QUERY_RESPONSE",
  parse(bytes) {
    return {
      title: "SMSG_QUEST_POI_QUERY_RESPONSE [2384 / 0x0950] (V5 / Build 16057 - WPP V5_0_5_16048)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUEST_POI_QUERY_RESPONSE"], ["Source", "WPP V5_0_5_16048"]]
    };
  }
});
