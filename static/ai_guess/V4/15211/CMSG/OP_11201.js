window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11201", {
  opcode: "OP_11201",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Counter", `${readU32(bytes, 0)}`], ["Coord X / Y", `${readF32(bytes, 4).toFixed(3)} / ${readF32(bytes, 8).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_FORCE_FLIGHT_BACK_SPEED_CHANGE_ACK [11201 / 0x2BC1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});