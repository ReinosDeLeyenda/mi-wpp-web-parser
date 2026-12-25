window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_11713", {
  opcode: "OP_11713",
  parse(bytes) {
    if (bytes.length < 2) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    return {
      title: "SMSG_ATTACKSTOP [11713 / 0x2DC1] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});