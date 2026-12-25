window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3700", {
  opcode: "OP_3700",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 4);
  return [["Value", `${readU32(bytes, 0)}`], ["Mover GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_ENABLE_GRAVITY [3700 / 0x0E74] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});