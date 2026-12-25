window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2268", {
  opcode: "OP_2268",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Quest / NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_QUERY_QUEST [2268 / 0x08DC] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});