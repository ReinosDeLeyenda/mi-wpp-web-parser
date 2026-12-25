window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9751", {
  opcode: "OP_9751",
  guessedName: "SMSG_ATTACK_START",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "SMSG_ATTACK_START [9751 / 0x2617] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Attacker + Victim Packed 128-bit GUIDs", hex]]
    };
  }
});