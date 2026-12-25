window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3069", {
  opcode: "OP_3069",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const st = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["QuestGiver GUID", g.formatted], ["Dialog Status", `${st}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_STATUS [3069 / 0x0BFD] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});