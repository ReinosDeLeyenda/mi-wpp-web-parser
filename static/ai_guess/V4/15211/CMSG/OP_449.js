window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_449", {
  opcode: "OP_449",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}`], ["Flags", `0x${readU32(bytes, 12).toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_START_STRAFE_RIGHT [449 / 0x01C1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});