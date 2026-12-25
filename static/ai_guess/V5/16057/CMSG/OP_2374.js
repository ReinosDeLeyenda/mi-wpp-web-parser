window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2374", {
  opcode: "OP_2374",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  return [["Guild GUID", readFullGuid(bytes, 0)?.formatted || "Unknown"], ["Player GUID", readFullGuid(bytes, 8)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_GUILD_INFO [2374 / 0x0946] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});