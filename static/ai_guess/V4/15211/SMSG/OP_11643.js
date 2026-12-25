window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11643", {
  opcode: "OP_11643",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Creature Entry", `${readU32(bytes, 0)}`], ["Creature GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_CREATURE_RESPONSE_ALT [11643 / 0x2D7B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});