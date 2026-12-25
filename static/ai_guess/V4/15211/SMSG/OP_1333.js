window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1333", {
  opcode: "OP_1333",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Value", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_FLAT_SPELL_MODIFIER_ALT [1333 / 0x0535] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});