window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2833", {
  opcode: "OP_2833",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State / Value", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_COLLISION_HEIGHT [2833 / 0x0B11] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});