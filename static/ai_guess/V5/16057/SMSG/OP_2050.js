window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2050", {
  opcode: "OP_2050",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 14) return null;
  return [["Count", `${readU32(bytes, 4)}`], ["[0] Faction", `${bytes[8]}`], ["[0] Modifier", `${readF32(bytes, 9).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_FACTION_STANDING_LIST [2050 / 0x0802] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});