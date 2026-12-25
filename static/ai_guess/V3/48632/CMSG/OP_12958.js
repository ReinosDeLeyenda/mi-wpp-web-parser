window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_12958", {
  opcode: "OP_12958",
  guessedName: "CMSG_QUERY_NPC_TEXT",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const npc = readGuid128(bytes, 0);
    return {
      title: "CMSG_QUERY_NPC_TEXT [12958 / 0x329E] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["NPC GUID", npc ? npc.formatted : "Unknown"], ["Text ID", `${readU32(bytes, bytes.length - 4)}`]]
    };
  }
});