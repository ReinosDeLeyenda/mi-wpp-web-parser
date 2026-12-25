window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_4013", {
  opcode: "OP_4013",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const spd = g.offset + 4 <= bytes.length ? readF32(bytes, g.offset).toFixed(3) : "?";
  return [["Unit GUID", g.formatted], ["Pitch Rate", `${spd}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_PITCH_RATE [4013 / 0x0FAD] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});