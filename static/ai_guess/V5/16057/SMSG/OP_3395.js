window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3395", {
  opcode: "OP_3395",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 10) return null;
  const qId = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 4);
  return [["Quest ID", `${qId}`], ["NPC GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_REQUEST_ITEMS [3395 / 0x0D43] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});