window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5172", {
  opcode: "OP_5172",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 6) return null;
  return [["Walk Speed", `${readF32(bytes, 2).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_WALK_SPEED [5172 / 0x1434] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});