window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2688", {
  opcode: "OP_2688",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 25) return null;
  return [["Header", `${readU32(bytes, 0)}`], ["Coord X", `${readF32(bytes, 21).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPLINE_MOVE_GRAVITY_ENABLE [2688 / 0x0A80] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});