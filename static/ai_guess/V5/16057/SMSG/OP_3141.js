window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3141", {
  opcode: "OP_3141",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const qId = bytes.length >= 21 ? readU32(bytes, 17) : 0;
  return [["NPC GUID", g ? g.formatted : "Unknown"], ["Quest ID", `${qId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_LIST_MESSAGE [3141 / 0x0C45] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});