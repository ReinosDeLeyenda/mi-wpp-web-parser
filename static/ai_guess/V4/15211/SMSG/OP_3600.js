window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3600", {
  opcode: "OP_3600",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 7) return null;
  return [["Speed", `${readF32(bytes, 3).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_RUN_BACK_SPEED [3600 / 0x0E10] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});