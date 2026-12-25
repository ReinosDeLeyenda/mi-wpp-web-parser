window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7925", {
  opcode: "OP_7925",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readFullGuid } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_CONTACT_STATUS [7925 / 0x1EF5] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", readFullGuid(bytes, 0).formatted]
      ]
    };
  }
});