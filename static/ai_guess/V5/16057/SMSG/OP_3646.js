window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3646", {
  opcode: "OP_3646",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 14) return null;
  const st = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 8);
  const spd = g && g.offset + 4 <= bytes.length ? readF32(bytes, g.offset).toFixed(3) : "?";
  return [["State", `${st}`], ["Unit GUID", g ? g.formatted : "Unknown"], ["Walk Speed", `${spd}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_WALK_SPEED [3646 / 0x0E3E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});