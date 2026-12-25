window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2801", {
  opcode: "OP_2801",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  return [["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Position (X, Y, Z)", `${readF32(bytes, 12).toFixed(3)}, ${readF32(bytes, 16).toFixed(3)}, ${readF32(bytes, 20).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_KNOCK_BACK [2801 / 0x0AF1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});