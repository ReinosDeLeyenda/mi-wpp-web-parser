window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3421", {
  opcode: "OP_3421",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 24) return null;
  const qId = readU32(bytes, 0);
  const lvl = readU32(bytes, 8);
  const texts = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(24)).match(/[\x20-\x7E]{5,}/g) || [];
  return [["Quest ID", `${qId}`], ["Quest Level", `${lvl}`], ["Title", texts[0] || "Unknown"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_QUEST_INFO_RESPONSE [3421 / 0x0D5D] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});