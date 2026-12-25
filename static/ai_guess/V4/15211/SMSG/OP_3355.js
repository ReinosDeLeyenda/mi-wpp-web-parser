window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3355", {
  opcode: "OP_3355",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`], ["NPC GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_COMPLETE_ALT [3355 / 0x0D1B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});