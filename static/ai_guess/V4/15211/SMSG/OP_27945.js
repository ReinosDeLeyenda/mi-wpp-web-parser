window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_27945", {
  opcode: "OP_27945",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_LEARNED_SPELL [27945 / 0x6D29] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spell ID", `${readU32(bytes, 0)}`]
      ]
    };
  }
});