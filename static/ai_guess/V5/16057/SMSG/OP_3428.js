window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3428", {
  opcode: "OP_3428",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Flags / Count", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_CLEAR_QUEST_COMPLETED_BITS [3428 / 0x0D64] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});