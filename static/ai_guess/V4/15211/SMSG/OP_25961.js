window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25961", {
  opcode: "OP_25961",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["NPC GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Menu / Title ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_LIST_MESSAGE [25961 / 0x6569] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});