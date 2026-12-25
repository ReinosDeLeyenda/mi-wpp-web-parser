window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2225", {
  opcode: "OP_2225",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const cnt = readU32(bytes, 0);
  const qIds = new Array();
  for (let i = 0; i < Math.min(cnt, 10) && 4 + (i + 1) * 4 <= bytes.length; i++) {
    qIds.push(readU32(bytes, 4 + i * 4));
  }
  return [["Quest Count", `${cnt}`], ["Quest IDs", qIds.join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_POI_QUERY_ALT [2225 / 0x08B1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});