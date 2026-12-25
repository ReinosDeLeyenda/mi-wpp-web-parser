window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2959", {
  opcode: "OP_2959",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 7) return null;
  const spd = readF32(bytes, 1).toFixed(3);
  const g = readPackedGuid(bytes, 5);
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Swim Speed", `${spd}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_SWIM_SPEED [2959 / 0x0B8F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});