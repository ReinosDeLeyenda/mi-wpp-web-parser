window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2595", {
  opcode: "OP_2595",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Pitch Rate", `${readF32(bytes, 1).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_PITCH_RATE_ALT [2595 / 0x0A23] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});