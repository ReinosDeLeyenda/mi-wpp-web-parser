window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2122", {
  opcode: "OP_2122",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g1 = readFullGuid(bytes, 0); if (!g1) return null;
  const g2 = readFullGuid(bytes, 8);
  return [["Unit GUID", g1.formatted], ["Target GUID", g2 ? g2.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_HIGHEST_THREAT_UPDATE_ALT [2122 / 0x084A] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});