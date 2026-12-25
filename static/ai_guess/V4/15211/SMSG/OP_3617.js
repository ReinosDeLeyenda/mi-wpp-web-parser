window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3617", {
  opcode: "OP_3617",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Speed / Value", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Param", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_SWIM_SPEED [3617 / 0x0E21] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});