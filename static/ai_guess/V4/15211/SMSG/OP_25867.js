window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25867", {
  opcode: "OP_25867",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const qId = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Player GUID", g.formatted], ["Quest ID", `${qId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_COMPLETE [25867 / 0x650B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});