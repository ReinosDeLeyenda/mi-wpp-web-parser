window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11667", {
  opcode: "OP_11667",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 1);
  const qId = bytes.length >= 12 ? readU32(bytes, 8) : 0;
  return [["NPC GUID", g ? g.formatted : "Unknown"], ["Quest ID", `${qId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_DETAILS [11667 / 0x2D93] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});