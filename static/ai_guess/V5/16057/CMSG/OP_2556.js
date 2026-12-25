window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2556", {
  opcode: "OP_2556",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["NPC GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Quest ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_GIVER_REQUEST_REWARD [2556 / 0x09FC] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});