window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3648", {
  opcode: "OP_3648",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 19) return null;
  return [["State", `${readU32(bytes, 2)}`], ["Speed", `${readF32(bytes, 15).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_RUN_BACK_SPEED [3648 / 0x0E40] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});