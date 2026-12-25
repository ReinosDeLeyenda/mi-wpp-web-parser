window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9634", {
  opcode: "OP_9634",
  guessedName: "SMSG_POWER_UPDATE",
  parse(bytes) {
    if (bytes.length < 11) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "SMSG_POWER_UPDATE [9634 / 0x25A2] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", g ? g.formatted : "Unknown"]]
    };
  }
});