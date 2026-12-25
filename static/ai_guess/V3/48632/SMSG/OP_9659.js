window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9659", {
  opcode: "OP_9659",
  guessedName: "SMSG_AURA_UPDATE_ALL",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_AURA_UPDATE_ALL [9659 / 0x25BB] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit Packed 128-bit GUID + Aura Flags", hex]]
    };
  }
});