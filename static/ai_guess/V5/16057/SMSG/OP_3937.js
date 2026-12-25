window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3937", {
  opcode: "OP_3937",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Header", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPLINE_MOVE_SET_RUN_BACK_SPEED [3937 / 0x0F61] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});