window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5157", {
  opcode: "OP_5157",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU16, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 19) return null;
  return [["Flags", `0x${readU16(bytes, 0).toString(16).toUpperCase()}`], ["Position (X, Y, Z)", `${readF32(bytes, 7).toFixed(3)}, ${readF32(bytes, 11).toFixed(3)}, ${readF32(bytes, 15).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE [5157 / 0x1425] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});