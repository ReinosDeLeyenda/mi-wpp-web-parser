window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3168", {
  opcode: "OP_3168",
  parse(bytes) {
    if (bytes.length < 21) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const map1 = readU32(bytes, 13);
    const map2 = readU32(bytes, 17);
    return {
      title: "SMSG_TRANSFER_PENDING [3168 / 0x0C60] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Target Map ID", `${map1}`],
        ["Origin Map ID", `${map2}`]
      ]
    };
  }
});