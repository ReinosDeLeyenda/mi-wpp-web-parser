window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2895", {
  opcode: "OP_2895",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 5) return null;
  return [["Modifier / Value", `${readU32(bytes, 0)}`], ["Slot", `${bytes[4]}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_FLAT_SPELL_MODIFIER_ALT [2895 / 0x0B4F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});