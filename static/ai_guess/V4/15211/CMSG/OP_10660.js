window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_10660", {
  opcode: "OP_10660",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Coord X / Y", `${readF32(bytes, 0).toFixed(3)} / ${readF32(bytes, 4).toFixed(3)}`], ["Counter", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_MOVE_FORCE_RUN_BACK_SPEED_CHANGE_ACK [10660 / 0x29A4] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});