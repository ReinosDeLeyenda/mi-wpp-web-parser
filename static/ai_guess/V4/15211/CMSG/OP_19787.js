window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19787", {
  opcode: "OP_19787",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Creature Entry", `${readU32(bytes, 0)}`], ["Creature GUID", readFullGuid(bytes, 4)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_CREATURE [19787 / 0x4D4B] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});