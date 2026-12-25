window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2905", {
  opcode: "OP_2905",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["State / Flags", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"], ["Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SPLINE_SET_RUN_MODE [2905 / 0x0B59] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});