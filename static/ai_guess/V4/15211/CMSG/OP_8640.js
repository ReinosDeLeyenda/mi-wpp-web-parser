window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_8640", {
  opcode: "OP_8640",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Skipped Time", `${readU32(bytes, 0)}`], ["Position (X, Y, Z)", `${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}, ${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_TIME_SKIPPED [8640 / 0x21C0] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});