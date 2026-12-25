window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3697", {
  opcode: "OP_3697",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Speed / Value", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Flags", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_FLIGHT_SPEED [3697 / 0x0E71] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});