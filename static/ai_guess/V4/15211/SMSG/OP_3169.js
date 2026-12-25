window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3169", {
  opcode: "OP_3169",
  parse(bytes) {
    if (bytes.length < 14) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const total = Math.floor((bytes.length - 2) / 12);
    const preview = [];
    for (let i = 0; i < Math.min(total, 6); i++) {
      const off = 2 + i * 12;
      preview.push(`#${i + 1}: ID=${readU32(bytes, off)}, Val=${readU32(bytes, off + 4)}`);
    }
    return {
      title: "SMSG_ALL_ACHIEVEMENT_DATA [3169 / 0x0C61] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Mask", `0x${bytes[0].toString(16).toUpperCase()} 0x${bytes[1].toString(16).toUpperCase()}`],
        ["Estimated Records (12B)", `${total}`],
        ["Sample Records", preview.join(" | ") || "None"]
      ]
    };
  }
});