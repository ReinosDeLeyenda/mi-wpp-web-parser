window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2992", {
  opcode: "OP_2992",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 7) return null;
  return [["Quest ID", `${readU32(bytes, 3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_COMPLETE [2992 / 0x0BB0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});