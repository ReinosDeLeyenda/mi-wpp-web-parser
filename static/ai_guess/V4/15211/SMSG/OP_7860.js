window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7860", {
  opcode: "OP_7860",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 0);
    const val1 = readF32(bytes, 4).toFixed(3);
    const val2 = readF32(bytes, 8).toFixed(3);
    const val3 = readF32(bytes, 12).toFixed(3);
    const spellOrId = readU32(bytes, bytes.length - 5);
    return {
      title: "SMSG_SPELL_EFFECT / MOVE [7860 / 0x1EB4] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags / Mask", `0x${flags.toString(16).toUpperCase()} (${flags})`],
        ["Vector / Coords (F32 x3)", `${val1}, ${val2}, ${val3}`],
        ["Trailing ID / Value", `${spellOrId}`]
      ]
    };
  }
});