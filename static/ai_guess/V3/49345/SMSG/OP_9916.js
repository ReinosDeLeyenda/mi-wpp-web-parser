window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9916", {
  opcode: "OP_9916",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_LEARNED_SPELL_ACK [9916 / 0x26BC] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["SpellID", `${readU32(bytes, 0)}`],
        ["Flags (Uint8)", `0x${bytes[4].toString(16).toUpperCase()}`]
      ]
    };
  }
});