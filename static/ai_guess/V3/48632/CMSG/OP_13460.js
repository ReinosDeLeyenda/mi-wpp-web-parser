window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13460", {
  opcode: "OP_13460",
  guessedName: "CMSG_CAST_SPELL",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "CMSG_CAST_SPELL [13460 / 0x3494] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target Packed GUID + Cast Payload", hex]]
    };
  }
});