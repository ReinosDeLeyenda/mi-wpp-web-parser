window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3690", {
  opcode: "OP_3690",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const qId = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["QuestGiver GUID", g ? g.formatted : "Unknown"], ["Quest / Item ID", `${qId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_COMPLETE [3690 / 0x0E6A] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});