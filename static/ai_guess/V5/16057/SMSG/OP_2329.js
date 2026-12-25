window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2329", {
  opcode: "OP_2329",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU16, readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 14) return null;
  return [["Map / Header", `${readU16(bytes, 0)}`], ["Entry 1 / Entry 2", `${readU32(bytes, 4)} / ${readU32(bytes, 8)}`], ["Reputation Records", `${readU16(bytes, 12)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_INITIAL_FACTIONS [2329 / 0x0919] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});