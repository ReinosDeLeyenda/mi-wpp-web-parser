window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5333", {
  opcode: "OP_5333",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Coord X / Y", `${readF32(bytes, 8).toFixed(3)} / ${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_TELEPORT [5333 / 0x14D5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});