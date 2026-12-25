window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17887", {
  opcode: "OP_17887",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const st = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["QuestGiver GUID", g ? g.formatted : "Unknown"], ["Status", `${st}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_STATUS [17887 / 0x45DF] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});