window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3291", {
  opcode: "OP_3291",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  const g = readPackedGuid(bytes, 4);
  return [["Spline ID", `${readU32(bytes, 0)}`], ["Mover GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_SPLINE_DONE [3291 / 0x0CDB] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});