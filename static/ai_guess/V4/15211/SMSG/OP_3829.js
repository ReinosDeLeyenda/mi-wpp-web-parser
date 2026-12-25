window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3829", {
  opcode: "OP_3829",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Header", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_COLLISION_HEIGHT [3829 / 0x0EF5] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});