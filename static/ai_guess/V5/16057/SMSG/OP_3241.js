window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3241", {
  opcode: "OP_3241",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Count / Flags", `${readU32(bytes, 0)}`], ["Quest / Reward ID", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_QUEST_COMPLETE_ALT [3241 / 0x0CA9] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});