window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9720", {
  opcode: "OP_9720",
  guessedName: "SMSG_GROUP_LIST",
  parse(bytes) {
    if (bytes.length < 22) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_GROUP_LIST [9720 / 0x25F8] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Group Flags", `0x${bytes[0].toString(16).toUpperCase()}`],
        ["Leader + Member Packed GUIDs & State", hex]
      ]
    };
  }
});