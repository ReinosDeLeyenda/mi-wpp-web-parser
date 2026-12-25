window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3955", {
  opcode: "OP_3955",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Quest ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_FAILED [3955 / 0x0F73] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});