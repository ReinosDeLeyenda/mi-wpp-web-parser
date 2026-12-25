window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3588", {
  opcode: "OP_3588",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Coord / Speed", `${readF32(bytes, 4).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_SWIM_SPEED [3588 / 0x0E04] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});