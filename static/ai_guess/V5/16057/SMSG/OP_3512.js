window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3512", {
  opcode: "OP_3512",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Creature Entry", `${readU32(bytes, 0)}`], ["Creature GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_CREATURE_RESPONSE_ALT [3512 / 0x0DB8] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});