window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3189", {
  opcode: "OP_3189",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Coord / Speed", `${readF32(bytes, 4).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_WALK_SPEED [3189 / 0x0C75] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});