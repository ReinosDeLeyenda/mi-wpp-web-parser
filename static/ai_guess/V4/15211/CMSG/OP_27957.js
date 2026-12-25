window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_27957", {
  opcode: "OP_27957",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_STATUS_QUERY [27957 / 0x6D35] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});