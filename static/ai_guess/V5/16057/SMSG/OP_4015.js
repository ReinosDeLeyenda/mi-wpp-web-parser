window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_4015", {
  opcode: "OP_4015",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const pts = g && g.offset < bytes.length ? bytes[g.offset] : 0;
  return [["Target GUID", g ? g.formatted : "None"], ["Combo Points", `${pts}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UPDATE_COMBO_POINTS [4015 / 0x0FAF] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});