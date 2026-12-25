window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_10528", {
  opcode: "OP_10528",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Counter", `${readU32(bytes, 0)}`], ["Coord X / Z", `${readF32(bytes, 4).toFixed(3)} / ${readF32(bytes, 12).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_SET_COLLISION_HEIGHT_ACK [10528 / 0x2920] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});