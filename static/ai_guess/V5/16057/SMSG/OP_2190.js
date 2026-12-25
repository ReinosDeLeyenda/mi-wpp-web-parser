window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2190", {
  opcode: "OP_2190",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  let off = 4;
  while (off < bytes.length && bytes[off] !== 0) off++;
  const name = new TextDecoder("utf-8").decode(bytes.slice(4, off));
  return [["Name / Pet Name", name || "Empty"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_PLAYER_NAME_RESPONSE [2190 / 0x088E] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});