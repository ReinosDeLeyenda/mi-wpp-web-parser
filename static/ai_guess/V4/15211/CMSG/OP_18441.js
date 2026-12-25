window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_18441", {
  opcode: "OP_18441",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Table Hash", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Record Count", `${readU32(bytes, 4)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_DB_QUERY_BULK [18441 / 0x4809] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});