window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11803", {
  opcode: "OP_11803",
  guessedName: "SMSG_AI_REACTION",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const guidHex = Array.from(bytes.slice(0, bytes.length - 1)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_AI_REACTION [11803 / 0x2E1B] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit Packed GUID", guidHex],
        ["Reaction Type", `0x${bytes[bytes.length - 1].toString(16).toUpperCase()} (${bytes[bytes.length - 1]})`]
      ]
    };
  }
});