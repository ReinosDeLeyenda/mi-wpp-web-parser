window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2322", {
  opcode: "OP_2322",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 1);
  const val = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Primary GUID", g ? g.formatted : "Unknown"], ["Block Header", `0x${val.toString(16).toUpperCase()}`], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMPRESSED_UPDATE_OBJECT [2322 / 0x0912] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});