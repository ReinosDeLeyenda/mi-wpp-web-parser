window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2576", {
  opcode: "OP_2576",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const val = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 6);
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Turn Rate / Value", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_TURN_RATE [2576 / 0x0A10] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});