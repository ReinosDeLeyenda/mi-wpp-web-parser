window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1765", {
  opcode: "OP_1765",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 7) return null;
  return [["New Run Speed", `${readF32(bytes, 3).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_FORCE_RUN_SPEED_CHANGE [1765 / 0x06E5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});