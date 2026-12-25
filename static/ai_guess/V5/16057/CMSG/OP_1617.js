window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1617", {
  opcode: "OP_1617",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Coord X / Y / Z", `${readF32(bytes, 0).toFixed(3)} / ${readF32(bytes, 8).toFixed(3)} / ${readF32(bytes, 12).toFixed(3)}`], ["Counter", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_FALL_RESET_ALT [1617 / 0x0651] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});