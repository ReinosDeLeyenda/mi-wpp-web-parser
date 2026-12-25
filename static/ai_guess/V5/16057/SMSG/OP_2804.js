window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2804", {
  opcode: "OP_2804",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["QuestGiver GUID", g ? g.formatted : "Unknown"], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_DETAILS_V2 [2804 / 0x0AF4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});