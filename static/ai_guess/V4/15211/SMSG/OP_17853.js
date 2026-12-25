window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17853", {
  opcode: "OP_17853",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Player GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Faction ID", `${readU32(bytes, 8)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_FACTION_STANDING [17853 / 0x45BD] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});