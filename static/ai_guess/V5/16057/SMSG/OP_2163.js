window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2163", {
  opcode: "OP_2163",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  const g = readPackedGuid(bytes, 8);
  return [["Entry / Type", `${readU32(bytes, 0)} / ${readU32(bytes, 4)}`], ["Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_UPDATE_OBJECT_CREATE_ALT [2163 / 0x0873] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});