window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_2848", {
  opcode: "OP_2848",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 7) return null;
  const cnt = bytes[2];
  const qIds = new Array();
  for (let i = 0; i < Math.min(cnt, 10) && 3 + (i + 1) * 4 <= bytes.length; i++) {
    qIds.push(readU32(bytes, 3 + i * 4));
  }
  return [["Quest Count", `${cnt}`], ["Quest IDs", qIds.join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "CMSG_QUEST_POI_QUERY_V2 [2848 / 0x0B20] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});