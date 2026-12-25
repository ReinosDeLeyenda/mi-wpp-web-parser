window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11523", {
  opcode: "OP_11523",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Quest ID", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_FAILED [11523 / 0x2D03] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});