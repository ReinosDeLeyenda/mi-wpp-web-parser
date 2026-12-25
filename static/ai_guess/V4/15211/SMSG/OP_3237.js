window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3237", {
  opcode: "OP_3237",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const val1 = readU32(bytes, 0);
    const val2 = readU32(bytes, 4);
    const guid = readPackedGuid(bytes, 8);
    return {
      title: "SMSG_SPELL_CATEGORY_UPDATE [3237 / 0x0CA5] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Param 1 (Uint32)", `${val1}`],
        ["Param 2 (Uint32)", `${val2}`],
        ["Target GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});