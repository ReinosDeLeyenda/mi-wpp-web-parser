window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5124", {
  opcode: "OP_5124",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Pitch Rate", `${readF32(bytes, 1).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_PITCH_RATE [5124 / 0x1404] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});