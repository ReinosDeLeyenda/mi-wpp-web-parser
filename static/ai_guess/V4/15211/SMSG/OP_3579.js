window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3579", {
  opcode: "OP_3579",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_REALM_SPLIT [3579 / 0x0DFB] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["State / Result (Uint32)", `${readU32(bytes, 0)}`]
      ]
    };
  }
});