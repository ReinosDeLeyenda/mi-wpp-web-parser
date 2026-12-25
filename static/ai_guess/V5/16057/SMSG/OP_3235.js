window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3235", {
  opcode: "OP_3235",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUEST_UPDATE_COMPLETE_ALT [3235 / 0x0CA3] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});