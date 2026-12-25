window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9722", {
  opcode: "OP_9722",
  guessedName: "SMSG_GROUP_MEMBER_UPDATE",
  parse(bytes) {
    if (bytes.length < 11) return null;
    const guidHex = Array.from(bytes.slice(1)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_GROUP_MEMBER_UPDATE [9722 / 0x25FA] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags", `0x${bytes[0].toString(16).toUpperCase()}`],
        ["Member Packed GUID", guidHex]
      ]
    };
  }
});