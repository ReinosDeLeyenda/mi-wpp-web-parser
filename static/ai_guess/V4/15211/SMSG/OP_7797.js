window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7797", {
  opcode: "OP_7797",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Flags", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_CLEAR_TARGET_NOTIFY [7797 / 0x1E75] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});