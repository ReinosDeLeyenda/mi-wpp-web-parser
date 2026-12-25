window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10096", {
  opcode: "OP_10096",
  guessedName: "SMSG_SPELL_GO",
  parse(bytes) {
    if (bytes.length < 46) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const spellId = readU32(bytes, 0);
    const x = readF32(bytes, 34).toFixed(3);
    const y = readF32(bytes, 38).toFixed(3);
    const z = readF32(bytes, 42).toFixed(3);
    return {
      title: "SMSG_SPELL_GO [10096 / 0x2770] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${spellId}`],
        ["Destination / Target Pos (X, Y, Z)", `${x}, ${y}, ${z}`]
      ]
    };
  }
});