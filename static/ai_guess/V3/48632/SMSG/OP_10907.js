window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10907", {
  opcode: "OP_10907",
  guessedName: "SMSG_QUESTGIVER_STATUS",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const npc = readGuid128(bytes, 0);
    const status = readU32(bytes, bytes.length - 4);
    return {
      title: "SMSG_QUESTGIVER_STATUS [10907 / 0x2A9B] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Questgiver GUID", npc ? npc.formatted : "Unknown"], ["Quest Status", `${status}`]]
    };
  }
});