window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3172", {
  opcode: "OP_3172",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 13) return null;
  return [["Quest ID", `${readU32(bytes, 9)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_GIVER_OFFER_REWARD_ALT [3172 / 0x0C64] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});