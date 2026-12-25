window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7873", {
  opcode: "OP_7873",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Header", bytes.length >= 4 ? `0x${readU32(bytes, 0).toString(16).toUpperCase()}` : "0"], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_COOLDOWN_EVENT [7873 / 0x1EC1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});