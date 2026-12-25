window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3437", {
  opcode: "OP_3437",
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
    return { title: "SMSG_GOSSIP_POI_OR_CREATURE_LIST [3437 / 0x0D6D] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});