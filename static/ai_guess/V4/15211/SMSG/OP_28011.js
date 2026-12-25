window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_28011", {
  opcode: "OP_28011",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_INITIALIZE_FACTIONS [28011 / 0x6D6B] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Count / Flags (Uint32)", `${readU32(bytes, 0)}`]
      ]
    };
  }
});