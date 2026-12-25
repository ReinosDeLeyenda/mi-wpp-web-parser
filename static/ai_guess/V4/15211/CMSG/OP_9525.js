window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_9525", {
  opcode: "OP_9525",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Item / Target GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_USE_ITEM [9525 / 0x2535] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});