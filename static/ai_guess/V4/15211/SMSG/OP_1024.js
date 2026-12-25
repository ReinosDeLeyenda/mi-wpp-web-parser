window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1024", {
  opcode: "OP_1024",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Coord X", `${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_FLIGHT_SPEED [1024 / 0x0400] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});