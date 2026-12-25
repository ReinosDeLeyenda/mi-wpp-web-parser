window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2447", {
  opcode: "OP_2447",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Spell / Event ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SPELL_COOLDOWN_EVENT [2447 / 0x098F] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});