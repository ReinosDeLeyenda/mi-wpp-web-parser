window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13468", {
  opcode: "OP_13468",
  guessedName: "CMSG_QUESTGIVER_STATUS_QUERY",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const npc = readGuid128(bytes, 0);
    return {
      title: "CMSG_QUESTGIVER_STATUS_QUERY [13468 / 0x349C] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Questgiver GUID", npc ? npc.formatted : "Unknown"]]
    };
  }
});