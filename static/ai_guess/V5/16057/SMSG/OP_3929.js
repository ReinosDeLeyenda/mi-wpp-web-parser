window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3929", {
  opcode: "OP_3929",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Reason / Quest ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_FAILED [3929 / 0x0F59] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});