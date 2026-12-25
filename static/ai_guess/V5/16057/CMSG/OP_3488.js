window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3488", {
  opcode: "OP_3488",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["NPC GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Quest ID", `${readU32(bytes, 8)}`], ["Reward Index", `${readU32(bytes, 12)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_CHOOSE_REWARD [3488 / 0x0DA0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});