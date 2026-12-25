window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11703", {
  opcode: "OP_11703",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  const cnt = readU32(bytes, 0);
  const entry = readU32(bytes, 4);
  const g = readFullGuid(bytes, 8);
  return [["Entries Count", `${cnt}`], ["[0] Entry", `${entry}`], ["[0] GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_GOSSIP_POI_OR_CREATURE_LIST [11703 / 0x2DB7] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});