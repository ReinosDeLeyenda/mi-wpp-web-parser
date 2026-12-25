window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9907", {
  opcode: "OP_9907",
  guessedName: "SMSG_CANCEL_AUTO_REPEAT",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "SMSG_CANCEL_AUTO_REPEAT [9907 / 0x26B3] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", g ? g.formatted : "Unknown"]]
    };
  }
});