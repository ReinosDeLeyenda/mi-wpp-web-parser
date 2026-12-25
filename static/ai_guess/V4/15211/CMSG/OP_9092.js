window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_9092", {
  opcode: "OP_9092",
  parse(bytes) {
    if (bytes.length < 2) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const target = readPackedGuid(bytes, 0);
    if (!target) return null;
    return {
      title: "CMSG_SET_SELECTION [9092 / 0x2384] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", target.formatted]
      ]
    };
  }
});