window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1603", {
  opcode: "OP_1603",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Table Hash", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Record Count / Payload", `${readU32(bytes, 4)} (${bytes.length}B)`]];
})();
    if (!fields) return null;
    return { title: "CMSG_DB_QUERY_BULK [1603 / 0x0643] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});