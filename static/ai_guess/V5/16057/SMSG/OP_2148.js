window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2148", {
  opcode: "OP_2148",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 6) return null;
  const ori = readF32(bytes, 0).toFixed(4);
  const g = readPackedGuid(bytes, 4);
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Orientation (rad)", `${ori}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_FACING [2148 / 0x0864] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});