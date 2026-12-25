window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_115", {
  opcode: "OP_115",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 12).toFixed(3)}`], ["Flags", `0x${readU32(bytes, 8).toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_START_PITCH_UP [115 / 0x0073] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});