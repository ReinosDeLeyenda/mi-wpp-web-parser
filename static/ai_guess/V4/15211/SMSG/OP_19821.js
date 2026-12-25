window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19821", {
  opcode: "OP_19821",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 9) return null;
  return [["NPC GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Status", `${bytes[8]}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_STATUS_SINGLE [19821 / 0x4D6D] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});