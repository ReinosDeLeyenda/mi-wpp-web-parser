window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25915", {
  opcode: "OP_25915",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Header", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Reason", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_FAILED_CAST [25915 / 0x653B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});