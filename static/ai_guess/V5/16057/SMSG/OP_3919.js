window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3919", {
  opcode: "OP_3919",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 15) return null;
  const spd = readF32(bytes, 11).toFixed(3);
  return [["Header", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Speed", `${spd}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_RUN_SPEED [3919 / 0x0F4F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});