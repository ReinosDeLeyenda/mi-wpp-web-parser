window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9801", {
  opcode: "OP_9801",
  guessedName: "SMSG_POWER_UPDATE",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_POWER_UPDATE [9801 / 0x2649] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit Packed GUID + Power Data", hex]]
    };
  }
});