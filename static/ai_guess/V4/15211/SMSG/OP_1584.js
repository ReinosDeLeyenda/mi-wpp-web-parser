window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1584", {
  opcode: "OP_1584",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Header", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPLINE_MOVE_UNROOT [1584 / 0x0630] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});