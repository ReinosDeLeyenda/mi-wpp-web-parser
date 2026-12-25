window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3814", {
  opcode: "OP_3814",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU16, readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const cnt = readU16(bytes, 2);
  return [["Spell Count", `${cnt}`], ["[0] Spell ID", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_INITIAL_SPELLS_ALT [3814 / 0x0EE6] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});