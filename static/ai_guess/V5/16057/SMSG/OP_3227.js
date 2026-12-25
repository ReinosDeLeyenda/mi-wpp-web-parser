window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3227", {
  opcode: "OP_3227",
  guessedName: "SMSG_CLEAR_TARGET",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    return {
      title: "SMSG_CLEAR_TARGET [3227 / 0x0C9B] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target GUID", guid.formatted]]
    };
  }
});