window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3186", {
  opcode: "OP_3186",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const item = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  const cnt = g.offset + 12 <= bytes.length ? readU32(bytes, g.offset + 8) : 0;
  return [["Receiver GUID", g.formatted], ["Item Entry", `${item}`], ["Count", `${cnt}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_ITEM_PUSH_RESULT [3186 / 0x0C72] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});