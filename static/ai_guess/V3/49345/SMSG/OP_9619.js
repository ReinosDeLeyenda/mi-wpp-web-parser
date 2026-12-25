window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9619", {
  opcode: "OP_9619",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const count = readU32(bytes, 1);
    const spells = new Array();
    for (let i = 0; i < count && 5 + (i + 1) * 4 <= bytes.length; i++) {
      spells.push(readU32(bytes, 5 + i * 4));
    }
    return {
      title: "SMSG_LEARNED_SPELLS [9619 / 0x2593] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spells Count", `${count}`],
        ["Spell IDs", spells.join(", ") || "None"]
      ]
    };
  }
});