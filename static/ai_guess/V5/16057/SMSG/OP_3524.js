window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3524", {
  opcode: "OP_3524",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Quest / NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_COMPLETE_NOTIFY [3524 / 0x0DC4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});