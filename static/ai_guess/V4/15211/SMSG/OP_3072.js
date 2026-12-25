window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3072", {
  opcode: "OP_3072",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Speed", `${readF32(bytes, 1).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_RUN_BACK_SPEED [3072 / 0x0C00] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});