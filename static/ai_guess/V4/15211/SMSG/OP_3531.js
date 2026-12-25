window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3531", {
  opcode: "OP_3531",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  let off = 4;
  while (off < bytes.length && bytes[off] !== 0) off++;
  const name = new TextDecoder("utf-8").decode(bytes.slice(4, off));
  return [["Player / Pet Name", name || "Empty"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_PLAYER_NAME_RESPONSE [3531 / 0x0DCB] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});