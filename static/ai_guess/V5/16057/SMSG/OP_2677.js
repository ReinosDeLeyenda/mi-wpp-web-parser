window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2677", {
  opcode: "OP_2677",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 20) return null;
  return [["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Speed", `${readF32(bytes, 16).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPLINE_MOVE_SET_FLIGHT_SPEED [2677 / 0x0A75] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});