window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2933", {
  opcode: "OP_2933",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Lock State", `${readU32(bytes, 0)}`], ["Parameter", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_BATTLE_PET_JOURNAL_LOCK [2933 / 0x0B75] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});