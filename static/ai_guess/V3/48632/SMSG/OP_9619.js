window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9619", {
  opcode: "OP_9619",
  guessedName: "SMSG_LEARNED_SPELLS",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flags = bytes[0];
    const count = readU32(bytes, 1);
    const spells = new Array();
    for (let i = 0; i < count && (5 + (i + 1) * 4) <= bytes.length; i++) {
      spells.push(readU32(bytes, 5 + i * 4));
    }
    return {
      title: "SMSG_LEARNED_SPELLS [9619 / 0x2593] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags", `${flags}`],
        ["Spell Count", `${count}`],
        ["Learned Spell IDs", spells.length ? spells.join(", ") : "None"]
      ]
    };
  }
});