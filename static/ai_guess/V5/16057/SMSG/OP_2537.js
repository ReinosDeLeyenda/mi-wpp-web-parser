window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2537", {
  opcode: "OP_2537",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 9) return null;
  const zoneId = readU32(bytes, 0);
  let off = 8;
  while (off < bytes.length && bytes[off] !== 0) off++;
  const msg = new TextDecoder("utf-8").decode(bytes.slice(8, off));
  return [["Zone / Sound ID", `${zoneId}`], ["Message", msg || "Empty"]];
})();
    if (!fields) return null;
    return { title: "SMSG_ZONE_UNDER_ATTACK_OR_BG_MSG [2537 / 0x09E9] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});