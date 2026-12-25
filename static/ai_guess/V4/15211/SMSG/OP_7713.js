window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7713", {
  opcode: "OP_7713",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 0);
    const entry = readU32(bytes, 8);
    const count = readU32(bytes, 14);
    const target = readPackedGuid(bytes, 28);
    return {
      title: "SMSG_ITEM_PUSH_RESULT [7713 / 0x1E21] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags / Type", `0x${flags.toString(16).toUpperCase()} (${flags})`],
        ["Item / Spell ID", `${entry}`],
        ["Count", `${count}`],
        ["Receiver GUID", target ? target.formatted : "Unknown"]
      ]
    };
  }
});