window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3232", {
  opcode: "OP_3232",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 9) return null;
  return [["GameObject Entry", `${readU32(bytes, 0)}`], ["GameObject GUID", readPackedGuid(bytes, 8)?.formatted || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_GAME_OBJECT [3232 / 0x0CA0] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});