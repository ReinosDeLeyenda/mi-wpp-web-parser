window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_8965", {
  opcode: "OP_8965",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Counter", `${readU32(bytes, 4)}`], ["Coord X / Z", `${readF32(bytes, 0).toFixed(3)} / ${readF32(bytes, 8).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_FORCE_RUN_SPEED_CHANGE_ACK [8965 / 0x2305] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});