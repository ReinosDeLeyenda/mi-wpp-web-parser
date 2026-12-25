window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5872", {
  opcode: "OP_5872",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 13) return null;
  return [["SwimBack Speed", `${readF32(bytes, 9).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_SWIM_BACK_SPEED [5872 / 0x16F0] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});