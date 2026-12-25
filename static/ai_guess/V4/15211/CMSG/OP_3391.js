window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_3391", {
  opcode: "OP_3391",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Text ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUERY_NPC_TEXT [3391 / 0x0D3F] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});