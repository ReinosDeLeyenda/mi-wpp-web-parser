window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_9567", {
  opcode: "OP_9567",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    const off = guid ? guid.offset : 0;
    const count = off + 4 <= bytes.length ? readU32(bytes, off) : 0;
    return {
      title: "SMSG_CRITERIA_UPDATE_LIST [9567 / 0x255F] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target GUID", guid ? guid.formatted : "Unknown"],
        ["Header Count / Value", `${count}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});