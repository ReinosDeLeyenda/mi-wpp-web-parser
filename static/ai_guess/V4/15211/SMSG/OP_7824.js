window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7824", {
  opcode: "OP_7824",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Coord / Speed", `${readF32(bytes, 8).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_FLIGHT_SPEED [7824 / 0x1E90] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});