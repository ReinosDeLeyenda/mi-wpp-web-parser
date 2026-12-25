window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19715", {
  opcode: "OP_19715",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  return [["NPC GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Player GUID", readFullGuid(bytes, 8)?.formatted || "Unknown"], ["Quest ID", `${readU32(bytes, 16)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_ADD_CREDIT [19715 / 0x4D03] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});