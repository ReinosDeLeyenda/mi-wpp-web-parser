window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_849", {
  opcode: "OP_849",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const qId = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 4);
  return [["Quest ID", `${qId}`], ["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_ACCEPT_QUEST [849 / 0x0351] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});