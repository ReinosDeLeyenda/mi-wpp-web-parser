window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1748", {
  opcode: "OP_1748",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readFullGuid } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_DESTROY_OBJECT [1748 / 0x06D4] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Object GUID", readFullGuid(bytes, 0).formatted]
      ]
    };
  }
});