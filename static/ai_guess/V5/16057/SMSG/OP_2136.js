window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2136", {
  opcode: "OP_2136",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  const qId = readU32(bytes, 8);
  const g = readPackedGuid(bytes, 16);
  return [["Quest ID", `${qId}`], ["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_OFFER_REWARD_MESSAGE [2136 / 0x0858] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});