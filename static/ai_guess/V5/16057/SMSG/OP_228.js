window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_228", {
  opcode: "OP_228",
  guessedName: "SMSG_QUEST_GIVER_OFFER_REWARD_MESSAGE",
  parse(bytes) {
    return {
      title: "SMSG_QUEST_GIVER_OFFER_REWARD_MESSAGE [228 / 0x00E4] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_QUEST_GIVER_OFFER_REWARD_MESSAGE"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
