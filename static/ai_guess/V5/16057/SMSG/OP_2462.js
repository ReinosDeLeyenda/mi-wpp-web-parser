window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2462", {
  opcode: "OP_2462",
  guessedName: "SMSG_ITEM_PUSH_RESULT",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0); if (!guid) return null;
    const itemId = bytes.length >= 24 ? readU32(bytes, 16) : readU32(bytes, guid.offset);
    return {
      title: "SMSG_ITEM_PUSH_RESULT [2462 / 0x099E] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Receiver GUID", guid.formatted],
        ["Item / Value ID", `${itemId}`]
      ]
    };
  }
});