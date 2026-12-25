window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3213", {
  opcode: "OP_3213",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  return [["Creature Entry", `${readU32(bytes, 0)}`], ["Creature GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_CREATURE [3213 / 0x0C8D] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});