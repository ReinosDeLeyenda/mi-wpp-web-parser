window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_3407", {
  opcode: "OP_3407",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`], ["NPC GUID", readFullGuid(bytes, 8)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_ACCEPT_QUEST [3407 / 0x0D4F] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});