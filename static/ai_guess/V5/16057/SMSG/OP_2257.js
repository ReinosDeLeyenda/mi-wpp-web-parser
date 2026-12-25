window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2257", {
  opcode: "OP_2257",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Destroyed GUID", g.formatted], ["Param", `${val}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_DESTROY_OBJECT [2257 / 0x08D1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});