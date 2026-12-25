window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10902", {
  opcode: "OP_10902",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const questId = readU32(bytes, 0);
    const questType = readU32(bytes, 9);
    const questLevel = readU32(bytes, 13);
    const minLevel = readU32(bytes, 29);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(480));
    const cleanText = rawStr.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    return {
      title: "SMSG_QUERY_QUEST_INFO_RESPONSE [10902 / 0x2A96] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quest ID", `${questId}`],
        ["Quest Type / Level", `Type: ${questType} | Level: ${questLevel} (Min: ${minLevel})`],
        ["Quest Text Preview", cleanText || "(Binary payload)"]
      ]
    };
  }
});