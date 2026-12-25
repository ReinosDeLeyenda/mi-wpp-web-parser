window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9955", {
  opcode: "OP_9955",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const player = readPackedGuid128(bytes, 12);
    return {
      title: "SMSG_QUEST_GIVER_STATUS [9955 / 0x26E3] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Entry / Quest ID", `${readU32(bytes, 0)}`],
        ["Status Flags", `0x${readU32(bytes, 4).toString(16).toUpperCase()} (${readU32(bytes, 4)})`],
        ["Target GUID", player ? player.formatted : "Unknown"]
      ]
    };
  }
});