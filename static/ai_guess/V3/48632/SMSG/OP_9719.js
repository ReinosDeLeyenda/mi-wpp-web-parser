window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9719", {
  opcode: "OP_9719",
  guessedName: "SMSG_GROUP_LIST",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readGuid128(bytes, 8);
    return {
      title: "SMSG_GROUP_LIST [9719 / 0x25F7] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["First Member GUID", g1 ? g1.formatted : "Unknown"],
        ["Estimated Members", `${Math.max(1, Math.floor((bytes.length - 8) / 9))}`]
      ]
    };
  }
});