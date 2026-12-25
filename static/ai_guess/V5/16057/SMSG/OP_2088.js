window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2088", {
  opcode: "OP_2088",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0); if (!g) return null;
  const fl = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g.formatted], ["Threat Flag", `${fl}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_THREAT_CLEAR [2088 / 0x0828] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});