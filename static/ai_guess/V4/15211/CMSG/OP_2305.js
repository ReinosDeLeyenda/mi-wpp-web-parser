window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2305", {
  opcode: "OP_2305",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Coord X / Y / Z", `${readF32(bytes, 0).toFixed(3)} / ${readF32(bytes, 8).toFixed(3)} / ${readF32(bytes, 12).toFixed(3)}`], ["Counter", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_STOP_SWIM [2305 / 0x0901] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});