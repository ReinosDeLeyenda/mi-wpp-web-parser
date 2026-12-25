window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3864", {
  opcode: "OP_3864",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Quest ID", `${readU32(bytes, 1)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_CLEAR_QUEST_COMPLETED_BIT [3864 / 0x0F18] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});