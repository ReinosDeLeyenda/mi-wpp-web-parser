window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_QUEST_POI_QUERY_RESPONSE", {
  opcode: "SMSG_QUEST_POI_QUERY_RESPONSE",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const qCount = readU32(bytes, 0);
    const firstQuestId = readU32(bytes, 4);
    const fU32 = readU32(bytes, bytes.length - 4);
    return {
      title: "SMSG_QUEST_POI_QUERY_RESPONSE [0x0950] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Quests Count", `${qCount}`],
        ["[0] Quest ID", `${firstQuestId}`],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});