window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5332", {
  opcode: "OP_5332",
  parse(bytes) {
    if (bytes.length < 2) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    return {
      title: "SMSG_SPELL_CHANNEL_UPDATE [5332 / 0x14D4] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});